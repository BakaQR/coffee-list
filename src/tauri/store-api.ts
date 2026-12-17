import { load } from '@tauri-apps/plugin-store'
import { nanoid } from 'nanoid'
import { updateTrayState } from './tray-manager'
import { updateAutoStartState } from './autostart'
import { BillItemModel } from '@renderer/type/bill'
import { tauriLog } from '@renderer/utils/logger'

// 设置
const storeSettings = await load('settings.json')
// 便签卡片数据集
const storeNoteCards = await load('note-card.json')
// 账单
const storeBill = await load('bill.json')

// 数据初始化
export const initialStore = async () => {
  if ((await storeSettings.keys()).length === 0) {
    await initialSettingData()
  }
  if ((await storeNoteCards.keys()).length === 0) {
    await initialNoteCardData()
  }
  if ((await storeBill.keys()).length === 0) {
    await initialBillData()
  }
}

// 设置
export interface SettingOptionsModel {
  iconTooltip: boolean
  showTray: boolean
  minimize: boolean
  autoStart: boolean
  notificationSound: boolean
}
const SETTINGOPTIONS = 'setting-options'
export const getSettingOptions = async () => {
  return await storeSettings.get<SettingOptionsModel>(SETTINGOPTIONS)
}
export const setSettingOptions = async (option: SettingOptionsModel) => {
  await storeSettings.set(SETTINGOPTIONS, option)
  await setOver()
}
// 用于执行数据更新后非渲染线程相关操作
const setOver = async () => {
  await updateTrayState()
  await updateAutoStartState()
}
const initialSettingData = async () => {
  const init: SettingOptionsModel = {
    iconTooltip: true,
    showTray: true,
    minimize: false,
    autoStart: false,
    notificationSound: true,
  }
  setSettingOptions(init)
}

// 便签卡片数据
export interface NoteCardModel {
  id: string
  title: string
  content: string
  isCheck: boolean
  notification: 'none' | 'once' | 'day'
  timePickerOnce?: string // 只通知一次 要选到具体的日期和时间
  timePickerDay?: string // 每天都通知 只需要选时间 不需要选日期
}
export const getNoteCardList = async () => {
  return (await storeNoteCards.get('list')) as unknown as NoteCardModel[]
}
export const setNoteCardList = async (list: NoteCardModel[]) => {
  await storeNoteCards.set('list', list)
}
export const addNoteCard = async (item: NoteCardModel) => {
  const list = await getNoteCardList()
  list.push(item)
}
export const modifyNoteCard = async (item: NoteCardModel) => {
  const list = await getNoteCardList()
  const i = list.find((i) => i.id === item.id)
  if (i) {
    Object.assign(i, item)
    await setNoteCardList(list)
  } else {
    console.log('修改 note card 出错: ', item)
  }
}
const initialNoteCardData = async () => {
  await storeSettings.set('id', 'note-card-list')
  // 默认便签数据
  const defaultNoteCard: NoteCardModel = {
    id: nanoid(10),
    title: '默认便签',
    content: '便签下方是功能区按钮\n可以左键拖动便签调整位置',
    isCheck: false,
    notification: 'none',
    timePickerOnce: '',
    timePickerDay: '',
  }
  await storeNoteCards.set('list', [defaultNoteCard])
}

// 上面的旧代码没有把数据类型放置到 /type 中，懒得动了，以后的都放在 /tpye 中

// ————————————————————账单————————————————————

const BILL_LIST = 'list'

// 获取账单列表 空数据返回空数组 避免返回 undefined 搞得每次使用都要判有无
export const getBillList = async () => {
  return (await storeBill.get<BillItemModel[]>(BILL_LIST)) ?? []
}

// 添加账单，tauri-sotre 从头部追加数据，数据源降序排列
// tauri-store 没有追加数据的函数，只能全量获取追加后再全量覆盖
export const addBill = async (bill: BillItemModel) => {
  try {
    const list = await getBillList()
    // 添加后根据 bill 的 date 进行降序排列后再重新覆盖数据源
    const nextList = [...[...list, bill]].sort((a, b) =>
      b.date.localeCompare(a.date)
    )
    await storeBill.set(BILL_LIST, nextList)
    return true
  } catch (e) {
    tauriLog('error', `[store-api] addBill失败: ${e}`)
    return false
  }
}

// 删除单张账单
export const deleteBill = async (bill: BillItemModel) => {
  try {
    const list = await getBillList()
    const nextList = list.filter((item) => item.uuid !== bill.uuid)
    // 根据前后两个 list 的长度来判断是否删除成功
    if (nextList.length === list.length) return false
    await storeBill.set(BILL_LIST, nextList)
    return true
  } catch (e) {
    tauriLog('error', `[store-api] deleteBill失败: ${e}`)
    return false
  }
}

// 设置账单，全量覆盖设置
export const setBillList = async (newList: BillItemModel[]) => {
  try {
    await storeBill.set(BILL_LIST, [...newList])
    return true
  } catch (e) {
    tauriLog('error', `[store-api] setBill失败: ${e}`)
    return false
  }
}

// 初始化数据
const initialBillData = async () => {
  await storeBill.set(BILL_LIST, [])
}

// ————————————————————账单，到此结束————————————————————
