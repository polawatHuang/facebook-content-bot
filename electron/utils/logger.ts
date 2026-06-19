import log from 'electron-log'

log.transports.file.level = 'info'
log.transports.console.level = 'debug'

// File path is auto-resolved by electron-log to app userData/logs/
export const logger = log
