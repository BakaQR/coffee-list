import { enqueuePersistedNotification } from '@renderer/tauri/notification-api'
import {
  getNoteCardList,
  modifyNoteCard,
  NoteCardModel,
  setNoteCardList,
} from '@renderer/tauri/store-api'
import { ref } from 'vue'
import dayjs from 'dayjs'
import emitter from '@renderer/utils/emitter'
import { logWarn, tauriLog } from '@renderer/utils/logger'
import duration from 'dayjs/plugin/duration'
import { formatDelay } from '@renderer/utils/time'

// 定时偏移 用于延后定时器的设定时间
// 由于电脑存在秒数时间波动，有时候会提前进行通知
// 导致定时时间到了后，下次通知时间是3秒后再次进行，从而导致重复通知的效果
// 目前仅在 startDailyLoop 中使用
const TIMER_OFFSET = 5000

// 定时器列表
const timerIdList: ReturnType<typeof setTimeout>[] = []

// 添加定时任务
export const addTimer = (callback: () => void, delay: number) => {
  const id = setTimeout(callback, delay) as ReturnType<typeof setTimeout>
  timerIdList.push(id)
  return id
}

// 清除所有定时器
export const clearTimer = () => {
  timerIdList.forEach((id) => clearTimeout(id))
  timerIdList.length = 0
}

const startDailyLoop = async (item: NoteCardModel) => {
  const scheduleNext = () => {
    const now = dayjs()
    let target = dayjs(item.timePickerDay, 'HH:mm')

    // fireAt 是真正允许发送通知的时间：设定时间 + 偏移
    let fireAt = target.add(TIMER_OFFSET, 'millisecond')

    // 只有当“设定时间 + 偏移”已经过去，才排到明天。
    // 例如现在提前发送通知时间 18:01:22，设定时间是 18:01，偏移 30 秒，
    // 那 fireAt 是今天 18:01:30，应再等 8 秒，而不是排到明天。
    if (fireAt.valueOf() <= now.valueOf()) {
      logWarn(
        'notification-timer',
        `目标时间: ${fireAt.format('YYYY-MM-DD HH:mm:ss')} 已过期`
      )
      target = target.add(1, 'day')
      fireAt = target.add(TIMER_OFFSET, 'millisecond')
      logWarn(
        'notification-timer',
        `重设通知时间: ${fireAt.format('YYYY-MM-DD HH:mm:ss')}`
      )
    }

    const delay = Math.max(0, fireAt.diff(now))
    const targetText = target.format('YYYY-MM-DD HH:mm:ss')
    const fireAtText = fireAt.format('YYYY-MM-DD HH:mm:ss')

    tauriLog(
      'info',
      `[notification-timer]: 「${item.title}」设置目标=${targetText}，` +
        `偏移触发时间=${fireAtText}，剩余=${formatDelay(delay)}`
    )

    const checkAndFire = async () => {
      // 当前时间与偏移触发时间进行比较，如果未达到触发时间则跳过
      const callbackTime = dayjs()
      const remaining = fireAt.diff(callbackTime)

      // setTimeout 提前回调时不通知，只按绝对时间重新等待。
      if (remaining > 0) {
        tauriLog(
          'warn',
          `[notification-timer]: 「${item.title}」计时器提前触发，` +
            `当前=${callbackTime.format('YYYY-MM-DD HH:mm:ss.SSS')}，` +
            `fireAt=${fireAtText}，重新等待=${remaining}ms`
        )

        addTimer(() => {
          void checkAndFire()
        }, remaining)

        return
      }

      const firedAt = callbackTime

      await enqueuePersistedNotification(
        '便签定时通知',
        `便签：「${item.title}」已到达设定时间`
      )
      emitter.emit('notification-over')

      tauriLog(
        'info',
        `[notification-timer]: 「${item.title}」通知完成，` +
          `目标=${targetText}，偏移触发时间=${fireAtText}，` +
          `实际触发=${firedAt.format('YYYY-MM-DD HH:mm:ss.SSS')}，` +
          `偏差=${firedAt.diff(fireAt)}ms`
      )

      scheduleNext()
    }

    addTimer(() => {
      void checkAndFire()
    }, delay)
  }

  scheduleNext()
}

const startOnce = async (item: NoteCardModel) => {
  const target = dayjs(item.timePickerOnce, 'YYYY-MM-DD HH:mm')
  const targetAccurate = target.format('YYYY-MM-DD HH:mm:ss')
  const delay = target.diff(dayjs())
  dayjs.extend(duration)
  const delayStr = dayjs.duration(delay).format('HH:mm:ss')
  tauriLog(
    'info',
    `[notification-timer]: 「${item.title}」添加计时器，剩余时间: ${delayStr}`
  )
  addTimer(async () => {
    item.notification = 'none'
    item.timePickerOnce = ''
    await modifyNoteCard(item)
    await enqueuePersistedNotification(
      '便签定时通知',
      '便签：「' + item.title + '」已到达设定时间'
    )
    emitter.emit('notification-over')
    tauriLog('info', `[notification-timer]: 已到达设定时间: ${targetAccurate}`)
  }, delay)
}

// 单例开关 禁止同时执行多次
const isRegistering = ref(false)
// 注册通知事件 目前是直接查询整个便签列表覆盖注册
export const registerNoteCardTimerTask = async () => {
  if (isRegistering.value) return
  isRegistering.value = true

  clearTimer()
  const list: NoteCardModel[] = await getNoteCardList()

  for (const item of list) {
    if (item.notification === 'none') continue
    if (item.notification === 'once') await startOnce(item)
    if (item.notification === 'day') await startDailyLoop(item)
  }

  isRegistering.value = false
}

// 单例开关 禁止同时执行多次
const isClear = ref(false)
// 清除所有便签的通知及定时器
export const clearNoteCardTimerTask = async () => {
  if (isClear.value) return
  isClear.value = true

  clearTimer()
  const list: NoteCardModel[] = await getNoteCardList()

  const clearedList = list.map((item) => ({
    ...item,
    notification: 'none' as const,
    timePickerOnce: '',
    timePickerDay: '',
  }))

  await setNoteCardList(clearedList)

  // 更新 pinia 中的便签列表
  emitter.emit('note-card-list-update')

  tauriLog('info', `[notification-timer]: 已清除所有计时器`)
  isClear.value = false
}
