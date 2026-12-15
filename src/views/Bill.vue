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
                    名字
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
                      :options="formTypeOptions"
                      class="w-25!"
                      @change="handleTypeSelectChange"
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
              <p v-for="item in list" :key="item.uuid">{{ item.text }}</p>
            </div>
          </a-card>
        </div>
      </div>
    </template>
  </LayoutTemplate>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive } from 'vue'
import LayoutTemplate from '@renderer/components/layout/LayoutTemplate.vue'
import {
  BillItemModel,
  BillItemTypeLable,
  BillItemTypeValue,
} from '@renderer/type/bill'
import { useNanoid } from '@renderer/utils/nanoid'
import type { Rule } from 'ant-design-vue/es/form'
import dayjs, { type Dayjs } from 'dayjs'
import { useBillStore } from '@renderer/pinia/stores/bill-store'

interface BillFormState {
  text?: string
  value?: number
  type?: BillItemTypeValue
  date?: Dayjs
}

const formState = reactive<BillFormState>({})

const formTypeOptions: {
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

const rules: Record<string, Rule[]> = {
  text: [
    {
      required: true,
      whitespace: true,
      message: '请输入名字',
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

const handleTypeSelectChange = () => {}

const handleAddBill = async () => {
  const addBillItem: BillItemModel = {
    uuid: useNanoid(),
    text: formState.text ?? '',
    value: formState.value ?? 0,
    type: formState.type ?? 'food',
    date: formState.date?.format('YYYY-MM-DD') ?? '0000-01-01',
  }
  billStore.addBill(addBillItem)
  resetForm()
}

const resetForm = () => {
  formState.text = undefined
  formState.type = formTypeOptions[0].value
  formState.date = dayjs()
  formState.value = 0
}

onMounted(() => {
  resetForm()
})
</script>
<style scoped lang="scss">
@use 'layout';
@use 'font' as font;
</style>
