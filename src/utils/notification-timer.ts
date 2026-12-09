import { enqueuePersistedNotification } from '@renderer/tauri/notification-api'
import {
  getNoteCardList,
  modifyNoteCard,
  NoteCardModel,
  setNoteCardList,
} from '@renderer/tauri/store-api'
import dayjs from 'dayjs'
import emitter from '@renderer/utils/emitter'
import { tauriLog } from './logger'
import duration from 'dayjs/plugin/duration'
import { ref } from 'vue'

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
    let target = dayjs(item.timePickerDay, 'HH:mm')
    const targetAccurate = target.format('YYYY-MM-DD HH:mm:ss')
    if (target.isBefore(dayjs())) target = target.add(1, 'day')
    const delay = target.diff(dayjs())
    dayjs.extend(duration)
    const delayStr = dayjs.duration(delay).format('HH:mm:ss')
    tauriLog('info', `[notification-timer]: 「${item.title}」添加计时器，剩余时间: ${delayStr}`)
    addTimer(async () => {
      await enqueuePersistedNotification(
        '便签定时通知',
        '便签：「' + item.title + '」已到达设定时间'
      )
      emitter.emit('notification-over')
      tauriLog('info', `[notification-timer]: 已到达设定时间: ${targetAccurate}`)
      scheduleNext()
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
  tauriLog('info', `[notification-timer]: 「${item.title}」添加计时器，剩余时间: ${delayStr}`)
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
  if(isRegistering.value) return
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
  if(isClear.value) return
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

  isClear.value = false
}
