# Tao database MariaDB (stationery) va PostgreSQL (stationery_vector).
# Chay tu thu muc goc du an:
#   powershell -ExecutionPolicy Bypass -File scripts\init-db.ps1
# Mat khau doc tu bien moi truong DB_PASSWORD / PG_PASSWORD, hoac tu backend\.env.

param([int]$DbPort = 3306)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $root

function Read-EnvValue([string]$name) {
    $file = Join-Path $root "backend\.env"
    if (-not (Test-Path $file)) { return $null }
    foreach ($line in Get-Content $file) {
        if ($line -match "^\s*$name=(.*)$") { return $Matches[1].Trim() }
    }
    return $null
}

function Find-Tool([string]$commandName, [string[]]$candidates) {
    $cmd = Get-Command $commandName -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    foreach ($path in $candidates) {
        if (Test-Path $path) { return $path }
    }
    return $null
}

$dbPassword = $env:DB_PASSWORD
if (-not $dbPassword) { $dbPassword = Read-EnvValue "DB_PASSWORD" }
$pgPassword = $env:PG_PASSWORD
if (-not $pgPassword) { $pgPassword = Read-EnvValue "PG_PASSWORD" }
$dbUser = if ($env:DB_USERNAME) { $env:DB_USERNAME } else { Read-EnvValue "DB_USERNAME" }
if (-not $dbUser) { $dbUser = "root" }
$pgUser = if ($env:PG_USERNAME) { $env:PG_USERNAME } else { "postgres" }

$mysql = Find-Tool "mysql" @(
    "D:\Tacvu\MariaDB\bin\mysql.exe",
    "C:\Program Files\MariaDB 12.2\bin\mysql.exe",
    "C:\Program Files\MariaDB 11.8\bin\mysql.exe"
)
if (-not $mysql) {
    $found = Get-ChildItem "C:\Program Files" -Filter mysql.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($found) { $mysql = $found.FullName }
}
if (-not $mysql) { throw "Khong tim thay mysql.exe. Cai MariaDB va them bin vao PATH." }

$psql = Find-Tool "psql" @(
    "D:\postgre\bin\psql.exe",
    "C:\Program Files\PostgreSQL\17\bin\psql.exe",
    "C:\Program Files\PostgreSQL\16\bin\psql.exe"
)
if (-not $psql) { throw "Khong tim thay psql.exe. Cai PostgreSQL va them bin vao PATH." }

Write-Output "Tao MariaDB database stationery..."
$env:MYSQL_PWD = $dbPassword
& $mysql -u $dbUser --protocol=tcp -h localhost -P $DbPort --default-character-set=utf8mb4 --abort-source-on-error -e "source database/schema.sql"
if ($LASTEXITCODE -ne 0) { throw "schema.sql that bai" }
foreach ($seed in @("seed-catalog-snapshot.sql", "seed-demo-accounts.sql", "seed-test-coupons.sql")) {
    & $mysql -u $dbUser --protocol=tcp -h localhost -P $DbPort --default-character-set=utf8mb4 --abort-source-on-error stationery -e "source database/$seed"
    if ($LASTEXITCODE -ne 0) { throw "$seed that bai." }
}
Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue

Write-Output "Tao PostgreSQL database stationery_vector..."
$env:PGPASSWORD = $pgPassword
& $psql -U $pgUser -h localhost -d postgres -v ON_ERROR_STOP=1 -c "SELECT 1 FROM pg_database WHERE datname = 'stationery_vector'" | Out-Null
$exists = & $psql -U $pgUser -h localhost -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = 'stationery_vector'"
if ($exists.Trim() -ne "1") {
    & $psql -U $pgUser -h localhost -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE stationery_vector;"
    if ($LASTEXITCODE -ne 0) { throw "CREATE DATABASE stationery_vector that bai" }
}
& $psql -U $pgUser -h localhost -d stationery_vector -v ON_ERROR_STOP=1 -f "database/pgvector-extensions.sql"
if ($LASTEXITCODE -ne 0) { throw "pgvector-extensions.sql that bai. Cai extension pgvector truoc (xem docs/HuongDan_Cai_PgVector.docx)." }
Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

Write-Output "Xong. Tai khoan demo: admin@vpp.vn / Admin@123 va an@gmail.com / Customer@123"
