const { spawnSync } = require('node:child_process')
const { existsSync } = require('node:fs')
const path = require('node:path')

const projectDirectory = path.resolve(__dirname, '..')
const variant = process.argv[2] || 'release'
if (!['debug', 'release'].includes(variant)) {
  throw new Error('Chọn biến thể Gradle debug hoặc release.')
}

// Biến thể release đóng gói JavaScript trong APK, dùng cho kiểm thử nội bộ.
// Nó không tạo thêm môi trường production của ứng dụng.
const buildEnvironment = {
  ...process.env,
  NODE_ENV: variant === 'release' ? 'production' : 'development'
}
const isWindows = process.platform === 'win32'
if (isWindows && !buildEnvironment.ANDROID_HOME && process.env.LOCALAPPDATA) {
  const sdkDirectory = path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk')
  if (existsSync(sdkDirectory)) {
    buildEnvironment.ANDROID_HOME = sdkDirectory
  }
}
if (isWindows && !buildEnvironment.JAVA_HOME && process.env.ProgramFiles) {
  const studioJavaDirectory = path.join(
    process.env.ProgramFiles,
    'Android',
    'Android Studio',
    'jbr'
  )
  if (existsSync(path.join(studioJavaDirectory, 'bin', 'java.exe'))) {
    buildEnvironment.JAVA_HOME = studioJavaDirectory
  }
}

const run = (command, args, cwd = projectDirectory, shell = false) => {
  const result = spawnSync(command, args, {
    cwd,
    env: buildEnvironment,
    stdio: 'inherit',
    shell,
    windowsHide: true
  })
  if (result.error) {
    throw result.error
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

run(process.execPath, [
  path.join(projectDirectory, 'node_modules', 'expo', 'bin', 'cli'),
  'prebuild',
  '--platform',
  'android',
  '--no-install'
])

run(
  isWindows ? 'gradlew.bat' : './gradlew',
  [
    variant === 'release' ? ':app:assembleRelease' : ':app:assembleDebug',
    '--console=plain',
    '--max-workers=2',
    '-PreactNativeArchitectures=arm64-v8a,x86_64'
  ],
  path.join(projectDirectory, 'android'),
  isWindows
)

const apkFile = path.join(
  projectDirectory,
  'android',
  'app',
  'build',
  'outputs',
  'apk',
  variant,
  `app-${variant}.apk`
)
if (!existsSync(apkFile)) {
  throw new Error('Gradle kết thúc nhưng chưa tìm thấy APK đầu ra.')
}
process.stdout.write(`\nAPK đã tạo: ${apkFile}\n`)
