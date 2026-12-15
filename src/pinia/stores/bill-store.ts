import { defineStore } from 'pinia'
import { ref } from 'vue'
import emitter from '@renderer/utils/emitter'
import { BillItemModel } from '@renderer/type/bill'
import { getBillList } from '@renderer/tauri/store-api'
import {
  addBill as storeAddBill,
  deleteBill as storeDeleteBill,
} from '@renderer/tauri/store-api'

export const useBillStore = defineStore('bill-store', () => {
  const list = ref<BillItemModel[]>([])

  const updateList = async () => {
    list.value = await getBillList()
  }

  const addBill = async (bill: BillItemModel) => {
    const isSuccess = await storeAddBill(bill)
    await updateList()
    return isSuccess
  }

  const deleteBill = async (bill: BillItemModel) => {
    const isSuccess = await storeDeleteBill(bill)
    await updateList()
    return isSuccess
  }

  // 事件总线——更新账单 list
  emitter.on('bill-list-update', updateList)

  return {
    list,
    updateList,
    addBill,
    deleteBill,
  }
})
