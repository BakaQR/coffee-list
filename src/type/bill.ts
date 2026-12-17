// 账单基础数据模型
export interface BillItemModel {
  // 随机值 唯一键
  uuid: string
  // 显示文本
  text: string
  // 价格
  value: number
  // 类型
  type: BillItemTypeValue
  // 日期
  date: string
}

// BillItemModel——type 下拉选择框选项
export type BillItemTypeValue = 'food' | 'daily' | 'electronics' | 'rent'
export type BillItemTypeLable = '食物' | '日用品' | '电子产品' | '房租'
export const BILL_ITEM_TYPE_OPTIONS: {
  value: BillItemTypeValue
  label: BillItemTypeLable
}[] = [
  {
    value: 'food',
    label: '食物',
  },
  {
    value: 'daily',
    label: '日用品',
  },
  {
    value: 'electronics',
    label: '电子产品',
  },
  {
    value: 'rent',
    label: '房租',
  },
]
