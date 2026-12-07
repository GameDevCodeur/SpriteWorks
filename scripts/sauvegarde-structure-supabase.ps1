# SpriteWorks — export du schéma PostgreSQL (structure + fonctions)
# Nécessite Supabase CLI v3, Docker Desktop démarré et une session "supabase login".
# Ce dump ne contient PAS les données des tables.

$ErrorActionPreference = "Stop"
$ProjectRef = "famsnjyemoyxilqfwxsf"

function Invoke-Checked {
    param([string]$Command, [string[]]$Arguments)
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "La commande '$Command $($Arguments -join ' ')' a échoué (code $LASTEXITCODE)."
    }
}

if (-not (Get-Command supabase -ErrorAction SilentlyContinue)) {
    throw "Supabase CLI est introuvable. Installez-la : https://supabase.com/docs/guides/cli/getting-started"
}
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw "Docker Desktop est requis pour exécuter pg_dump via Supabase CLI."
}

Write-Host "Vérification de Docker…" -ForegroundColor Cyan
Invoke-Checked "docker" @("info", "--format", "{{.ServerVersion}}") | Out-Host

$desktop = [Environment]::GetFolderPath("Desktop")
$backupFolder = Join-Path $desktop "SpriteWorks-Sauvegardes"
New-Item -ItemType Directory -Force -Path $backupFolder | Out-Null
$stamp = Get-Date -Format "yyyy-MM-dd_HHmmss"
$outputFile = Join-Path $backupFolder "spriteworks-schema-$stamp.sql"
$tempFolder = Join-Path $env:TEMP ("spriteworks-schema-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tempFolder | Out-Null

try {
    Push-Location $tempFolder
    Write-Host "Initialisation du dossier temporaire…" -ForegroundColor Cyan
    Invoke-Checked "supabase" @("init")

    Write-Host "Connexion au projet SpriteWorks. Saisissez le mot de passe PostgreSQL si demandé…" -ForegroundColor Cyan
    Invoke-Checked "supabase" @("link", "--project-ref", $ProjectRef)

    Write-Host "Export du schéma, des fonctions, vues, déclencheurs et politiques RLS…" -ForegroundColor Cyan
    Invoke-Checked "supabase" @("db", "dump", "--remote", "-f", $outputFile)

    if (-not (Test-Path $outputFile) -or (Get-Item $outputFile).Length -lt 100) {
        throw "Le fichier SQL n'a pas été créé correctement."
    }

    Write-Host ""
    Write-Host "Sauvegarde terminée :" -ForegroundColor Green
    Write-Host $outputFile -ForegroundColor Green
    Write-Host ("Taille : {0:N0} Ko" -f ((Get-Item $outputFile).Length / 1KB))
    Write-Host "Aucune donnée de table n'est incluse dans ce fichier."
    Start-Process explorer.exe -ArgumentList $backupFolder
}
finally {
    Pop-Location -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $tempFolder -Recurse -Force -ErrorAction SilentlyContinue
}
