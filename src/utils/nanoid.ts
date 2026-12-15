import { nanoid } from 'nanoid'

// 使用16位数的随机字符当作id
export const useNanoid = () => {
  return nanoid(16)
}
