/* global __dirname */
const { load } = require('@expo/env')

// Expo có thể đọc app config trước khi nạp .env ở lệnh export/prebuild.
load(__dirname, { silent: true })
const { env } = require('./src/shared/config/env')

module.exports = { env }
