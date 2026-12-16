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

// BillItemModel——type 下拉选择框的 value 和 label
export type BillItemTypeValue = 'food' | 'daily' | 'electronics' | 'rent'
export type BillItemTypeLable = '食物' | '日用品' | '电子产品' | '房租'
