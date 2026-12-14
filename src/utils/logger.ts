// 将信息写到应用数据目录的log文件中

import {
  debug,
  info,
  warn,
  error,
  trace,
  LogOptions,
} from '@tauri-apps/plugin-log'

type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'trace'

// LogLevel 对应的每一个函数 用于写入到日志文件中
const tauriLogLevelToFunction: Record<
  LogLevel,
  (message: string, options?: LogOptions | undefined) => Promise<void>
> = {
  // debug(LogLevel中的'debug'): debug("@tauri-apps/plugin-log"中的debug函数)
  debug,
  info,
  warn,
  error,
  trace,
}

// 写入到日志文件
export const tauriLog = async (level: LogLevel, value: unknown) => {
  const writeLog = tauriLogLevelToFunction[level]
  let logContent: string
  if (typeof value === 'string') {
    logContent = value
  } else {
    try {
      logContent = JSON.stringify(value) ?? String(value)
    } catch (reason) {
      const detail = reason instanceof Error ? reason.message : String(reason)
      logContent = `[logger] 序列化失败: ${detail}; 原值=${String(value)}`
    }
  }

  await writeLog(logContent)
}

// 控制台输出的日志
export const log = (name: string, ...args: unknown[]) => {
  console.log(`[${name}]: `, ...args)
}
export const logWarn = (name: string, ...args: unknown[]) => {
  console.warn(`[${name}]: `, ...args)
}
export const logError = (name: string, ...args: unknown[]) => {
  console.error(`[${name}]: `, ...args)
}
