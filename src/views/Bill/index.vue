<template>
  <LayoutTemplate title="账单">
    <template #bodyContent>
      <div class="mt-4 mb-4 pl-4 pr-4 flex flex-col gap-4">
        <a-card :bordered="false" hoverable class="cursor-default!">
          <a-form
            :model="formState"
            :rules="rules"
            layout="inline"
            class="w-full"
            @finish="handleAddBill"
          >
            <div class="w-full flex justify-between items-center gap-4">
              <div class="flex gap-4">
                <a-form-item name="text" class="m-0!">
                  <div class="flex items-center gap-1">
                    名称
                    <a-input v-model:value="formState.text" class="w-30!" />
                  </div>
                </a-form-item>
                <a-form-item name="value" class="m-0!">
                  <div class="flex items-center gap-1">
                    价格
                    <a-input-number
                      v-model:value="formState.value"
                      class="w-20!"
                      :min="0"
                    />
                  </div>
                </a-form-item>
                <a-form-item name="type" class="m-0!">
                  <div class="flex items-center gap-1">
                    类型
                    <a-select
                      v-model:value="formState.type"
                      :options="BILL_ITEM_TYPE_OPTIONS"
                      class="w-25!"
                    />
                  </div>
                </a-form-item>
                <a-form-item name="date" class="m-0!">
                  <div class="flex items-center gap-1">
                    日期
                    <a-date-picker
                      v-model:value="formState.date"
                      :allow-clear="false"
                      class="w-30!"
                    />
                  </div>
                </a-form-item>
              </div>
              <div class="flex gap-1 h-full">
                <a-button type="primary" html-type="submit">
                  <span> 添加 </span>
                </a-button>
              </div>
            </div>
          </a-form>
        </a-card>

        <div>
          <a-card>
            <div class="flex flex-col gap-4">
              <a-table :columns="columns" :data-source="list" bordered>
                <template
                  #bodyCell="{
                    column,
                    record,
                  }: {
                    column: any
                    record: BillItemModel
                  }"
                >
                  <template v-if="column.key === 'text'">
                    {{ record.text }}
                  </template>
                  <template v-else-if="column.key === 'value'">
                    <a-tag
                      :color="getValueTagColor(record.value)"
                      class="mx-0!"
                    >
                      {{ record.value }}
                    </a-tag>
                  </template>
                  <template v-else-if="column.key === 'type'">
                    {{ findFormTypeByValue(record.type) }}
                  </template>
                  <template v-else-if="column.key === 'date'">
                    {{ formatDate(record.date) }}
                  </template>
                  <template v-else-if="column.key === 'action'">
                    <a-button
                      type="primary"
                      size="small"
                      danger
                      @click="handleDelete(record)"
                    >
                      <span class="text-mini">删除</span>
                    </a-button>
                  </template>
                </template>
              </a-table>
            </div>
          </a-card>
        </div>
      </div>
    </template>
  </LayoutTemplate>
</template>

<script setup lang="ts">
import { computed, h, onMounted, reactive } from 'vue'
import LayoutTemplate from '@renderer/components/layout/LayoutTemplate.vue'
import {
  BILL_ITEM_TYPE_OPTIONS,
  BillItemModel,
  BillItemTypeValue,
} from '@renderer/type/bill'
import { useNanoid } from '@renderer/utils/nanoid'
import type { Rule } from 'ant-design-vue/es/form'
import dayjs, { type Dayjs } from 'dayjs'
import { useBillStore } from '@renderer/pinia/stores/bill-store'
import { message, Modal } from 'ant-design-vue'
import { ExclamationCircleOutlined } from '@ant-design/icons-vue'
import { formatDate } from '@renderer/utils/format'

// 表格列
const columns = [
  {
    title: '名称',
    dataIndex: 'text',
    key: 'text',
  },
  {
    title: '价格',
    dataIndex: 'value',
    key: 'value',
    align: 'center',
    sorter: (a: BillItemModel, b: BillItemModel) => a.value - b.value,
  },
  {
    title: '类型',
    dataIndex: 'type',
    key: 'type',
    align: 'center',
  },
  {
    title: '日期',
    dataIndex: 'date',
    key: 'date',
    align: 'center',
    sorter: (a: BillItemModel, b: BillItemModel) =>
      dayjs(a.date).valueOf() - dayjs(b.date).valueOf(),
    // 只有升序
    sortDirections: ['ascend'],
  },
  {
    title: '操作',
    dataIndex: 'action',
    key: 'action',
    align: 'center',
  },
]

// 账单查询数据
interface BillFormState {
  text?: string
  value?: number
  type?: BillItemTypeValue
  date?: Dayjs
}
const formState = reactive<BillFormState>({})
const findFormTypeByValue = (v: BillItemTypeValue) => {
  return BILL_ITEM_TYPE_OPTIONS.find((item) => item.value === v)?.label
}

const rules: Record<string, Rule[]> = {
  text: [
    {
      required: true,
      whitespace: true,
      message: '请输入名称',
      trigger: 'blur',
    },
  ],
  value: [
    {
      required: true,
      type: 'number',
      message: '请输入价格',
      trigger: 'change',
    },
  ],
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
  date: [{ required: true, message: '请选择日期', trigger: 'change' }],
}

const billStore = useBillStore()

const list = computed(() => billStore.list)

// 新增账单
const handleAddBill = async () => {
  // 补全时分秒，用于排序
  const now = dayjs()
  const selectedDate = formState.date ?? now
  // 如果添加日期不是今天，则直接设为23:59:59，让降序显示时显示在当天的最顶端
  const billDate = selectedDate.isSame(now, 'day')
    ? selectedDate
        .hour(now.hour())
        .minute(now.minute())
        .second(now.second())
        .millisecond(0)
    : selectedDate.hour(23).minute(59).second(59).millisecond(0)

  const addBillItem: BillItemModel = {
    uuid: useNanoid(),
    text: formState.text ?? '',
    value: formState.value ?? 0,
    type: formState.type ?? 'food',
    date: billDate.format('YYYY-MM-DD HH:mm:ss'),
  }
  billStore.addBill(addBillItem)
  resetForm()
}

// 删除账单
const handleDelete = async (record: BillItemModel) => {
  Modal.confirm({
    title: '删除账单',
    icon: h(ExclamationCircleOutlined),
    content: '确定要删除这张账单吗？删除后不可恢复！',
    okText: '确定',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      await billStore.deleteBill(record)
      message.success('删除成功')
    },
    onCancel() {},
  })
}

// 重置查询
const resetForm = () => {
  formState.text = undefined
  formState.type = BILL_ITEM_TYPE_OPTIONS[0].value
  formState.date = dayjs()
  formState.value = 0
}

// 获取价格对应的tag颜色
const getValueTagColor = (value: number) => {
  if (value < 10) return 'blue'
  if (value < 20) return 'green'
  if (value < 30) return 'orange'
  if (value < 50) return 'pink'
  if (value >= 50) return 'red'
}

onMounted(() => {
  resetForm()
})
</script>
<style scoped lang="scss">
@use 'layout';
@use 'font' as font;
</style>
