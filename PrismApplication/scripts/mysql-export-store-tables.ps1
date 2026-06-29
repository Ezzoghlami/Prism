# Copie uniquement les tables "store management" de lms_db vers lms_db2.
# Cas typique: lms_db2 contient deja users / cours / etc., mais pas (ou vide) le module store.
#
# Prerequis: mysqldump et mysql dans le PATH.
#
# Usage:
#   1) Les tables store N'EXISTENT PAS encore sur lms_db2 (ou vous voulez recreer DDL + donnees):
#        .\mysql-export-store-tables.ps1 -MyUser root -MyPassword "xxx"
#
#   2) Les tables store EXISTENT DEJA (meme schema que lms_db), vous voulez seulement inserer les lignes:
#        .\mysql-export-store-tables.ps1 -MyUser root -MyPassword "xxx" -DataOnly
#      Si des lignes existent deja et vous voulez les remplacer:
#        .\mysql-export-store-tables.ps1 -MyUser root -MyPassword "xxx" -DataOnly -TruncateTarget
#
# Optionnel: -MyHost 127.0.0.1 -SourceDb lms_db -TargetDb lms_db2

param(
  [string] $MyHost = "127.0.0.1",
  [string] $MyUser = "root",
  [string] $MyPassword = "",
  [string] $SourceDb = "lms_db",
  [string] $TargetDb = "lms_db2",
  [switch] $TruncateTarget = $false,
  # Si $true: dump INSERT seulement (tables cible deja creees, ex. par Spring/JPA sur lms_db2).
  [switch] $DataOnly = $false
)

$ErrorActionPreference = "Stop"

# Ordre compatible FKs store (parent -> enfant)
$tables = @(
  "categories",
  "products",
  "carts",
  "cart_items",
  "orders",
  "order_items",
  "external_products",
  "invoice_pdf_config",
  "store_page_view_event",
  "store_daily_visitor",
  "store_user_activity"
)

$dumpFile = Join-Path $PSScriptRoot "store_tables_export.sql"

$passArg = ""
if ($MyPassword -ne "") {
  $passArg = "-p$MyPassword"
}

$dataOnlyArg = ""
if ($DataOnly) {
  $dataOnlyArg = "--no-create-info"
}

Write-Host "Mode: $(if ($DataOnly) { 'DONNEES SEULEMENT (--no-create-info)' } else { 'STRUCTURE + DONNEES (CREATE + INSERT)' })"
Write-Host "Dump depuis $SourceDb -> $dumpFile ..."

$tableList = $tables -join " "
$dumpCmd = "mysqldump -h $MyHost -u $MyUser $passArg --single-transaction --routines=0 --triggers=0 --events=0 $dataOnlyArg $SourceDb $tableList > `"$dumpFile`""
cmd /c $dumpCmd
if ($LASTEXITCODE -ne 0) {
  throw "mysqldump a echoue (code $LASTEXITCODE)."
}

Write-Host "Import vers $TargetDb ..."
$prefix = @"
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS=0;
SET UNIQUE_CHECKS=0;
"@

$suffix = @"
SET UNIQUE_CHECKS=1;
SET FOREIGN_KEY_CHECKS=1;
"@

$body = Get-Content -Raw -LiteralPath $dumpFile
if ($TruncateTarget) {
  # TRUNCATE dans l'ordre inverse des FK pour eviter erreurs si FK actives (on les coupe quand meme).
  $rev = $tables.Clone()
  [Array]::Reverse($rev)
  $truncateSql = ($rev | ForEach-Object { "TRUNCATE TABLE ``$_``;" }) -join "`n"
  $fullSql = $prefix + "`n" + $truncateSql + "`n" + $body + "`n" + $suffix
} else {
  $fullSql = $prefix + "`n" + $body + "`n" + $suffix
}

$importFile = Join-Path $PSScriptRoot "store_tables_import.sql"
Set-Content -Path $importFile -Value $fullSql -Encoding UTF8
cmd /c "mysql -h $MyHost -u $MyUser $passArg $TargetDb < `"$importFile`""
if ($LASTEXITCODE -ne 0) {
  throw "mysql import a echoue (code $LASTEXITCODE)."
}
Remove-Item -Force $importFile

Write-Host "Termine. Dump conserve: $dumpFile"
