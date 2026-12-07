$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    & .\mvnw.cmd -q -DskipTests package
    if ($LASTEXITCODE -ne 0) { throw 'Backend build failed; sample data was not seeded.' }
    & java '-Dfile.encoding=UTF-8' '-Dloader.main=com.n4marco.aoraforumbackend.bootstrap.demo.DemoSeedCommand' `
        -cp 'target/btl/aoraforum-backend-1.0.0.jar' `
        org.springframework.boot.loader.launch.PropertiesLauncher
    if ($LASTEXITCODE -ne 0) { throw 'Seed failed. Check the output above; the database transaction was rolled back.' }
} finally {
    Pop-Location
}
