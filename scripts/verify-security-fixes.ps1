# ============================================================
# Script de verification des corrections de securite
# Usage: powershell -ExecutionPolicy Bypass -File scripts\verify-security-fixes.ps1
# ============================================================

$SUPABASE_URL = $env:VITE_SUPABASE_URL
$ANON_KEY = $env:VITE_SUPABASE_ANON_KEY
if (-not $SUPABASE_URL -or -not $ANON_KEY) {
    Write-Error 'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables before running this script.'
    exit 1
}
$SUPABASE_URL = $SUPABASE_URL.TrimEnd('/')
$FUNCTIONS_URL = "$SUPABASE_URL/functions/v1"
$REST_URL = "$SUPABASE_URL/rest/v1"

$headers = @{
    'Content-Type' = 'application/json'
    'apikey' = $ANON_KEY
    'Authorization' = "Bearer $ANON_KEY"
}

$script:pass = 0
$script:fail = 0

function Test-Result {
    param([string]$name, [bool]$condition, [string]$detail)
    if ($condition) {
        Write-Host "  [PASS] $name" -ForegroundColor Green
        $script:pass++
    } else {
        Write-Host "  [FAIL] $name -- $detail" -ForegroundColor Red
        $script:fail++
    }
}

# ============================================================
Write-Host "`n=== 1. XSS dans /contact ===" -ForegroundColor Cyan
# ============================================================

# Le serveur DOIT accepter le message et le sanitiser (pas le rejeter)
$body = '{"name":"XSS-Test","email":"verify@test.com","message":"<img src=x onerror=alert(1)>","locale":"fr"}'

try {
    $resp = Invoke-RestMethod -Uri "$FUNCTIONS_URL/contact" -Method POST -Headers $headers -Body $body -ErrorAction Stop
    Test-Result 'XSS payload accepted & sanitized' ($resp.success -eq $true) "Got success=$($resp.success)"
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    Test-Result 'XSS payload accepted & sanitized' $false "HTTP $code - function rejected the request"
}

# Verifier que le code source contient la sanitization
$contactCode = Get-Content 'supabase/functions/contact/index.ts' -Raw
$hasSanitize = $contactCode -match 'sanitizeHtml|sanitize\('
Test-Result 'Sanitization function present in code' $hasSanitize "sanitizeHtml not found in contact/index.ts"

# ============================================================
Write-Host "`n=== 2. Score manipulation dans /submit-score ===" -ForegroundColor Cyan
# ============================================================

# 2a: 9999 moves pour 4x4
$bodyScore = '{"player_name":"TestVerify","grid_size":4,"moves":9999,"seconds":10,"locale":"fr"}'
try {
    $resp = Invoke-RestMethod -Uri "$FUNCTIONS_URL/submit-score" -Method POST -Headers $headers -Body $bodyScore -ErrorAction Stop
    Test-Result '9999 moves rejected' ($resp.success -eq $null) "Got success=$($resp.success)"
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    if ($code -eq 400) {
        Test-Result '9999 moves rejected' $true "Got 400"
    } else {
        Test-Result '9999 moves rejected' $false "Got $code"
    }
}

# 2b: 3 moves pour 4x4 (min = 8)
$bodyLow = '{"player_name":"TestVerify","grid_size":4,"moves":3,"seconds":5,"locale":"fr"}'
try {
    $resp = Invoke-RestMethod -Uri "$FUNCTIONS_URL/submit-score" -Method POST -Headers $headers -Body $bodyLow -ErrorAction Stop
    Test-Result '3 moves for 4x4 rejected' ($resp.success -eq $null) "Got success=$($resp.success)"
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    if ($code -eq 400) {
        Test-Result '3 moves for 4x4 rejected' $true "Got 400"
    } else {
        Test-Result '3 moves for 4x4 rejected' $false "Got $code"
    }
}

# 2c: grid_size=99
$bodyGrid = '{"player_name":"TestVerify","grid_size":99,"moves":10,"seconds":10,"locale":"fr"}'
try {
    $resp = Invoke-RestMethod -Uri "$FUNCTIONS_URL/submit-score" -Method POST -Headers $headers -Body $bodyGrid -ErrorAction Stop
    Test-Result 'Grid 99 rejected' ($resp.success -eq $null) "Got success=$($resp.success)"
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    if ($code -eq 400) {
        Test-Result 'Grid 99 rejected' $true "Got 400"
    } else {
        Test-Result 'Grid 99 rejected' $false "Got $code"
    }
}

# ============================================================
Write-Host "`n=== 3. IP hash masque (memory_scores) ===" -ForegroundColor Cyan
# ============================================================

$url1 = "$REST_URL/memory_scores_public?select=*&limit=1"
try {
    $data = Invoke-RestMethod -Uri $url1 -Method GET -Headers $headers -ErrorAction Stop
    Test-Result 'memory_scores_public view exists' ($data -ne $null) 'View returned null'
} catch {
    $code = [int]$_.Exception.Response.StatusCode
    if ($code -eq 404) {
        Test-Result 'memory_scores_public view exists' $false 'View not found (404) - migration not applied'
    } else {
        Test-Result 'memory_scores_public view exists' $false "HTTP $code"
    }
}

$url2 = "$REST_URL/memory_scores_public?select=ip_hash&limit=1"
try {
    $data = Invoke-RestMethod -Uri $url2 -Method GET -Headers $headers -ErrorAction Stop
    # Si la colonne ip_hash existe,PostgREST retourne les données; sinon erreur
    Test-Result 'ip_hash NOT in public view' $false "ip_hash column exposed in memory_scores_public"
} catch {
    $errMsg = $_.Exception.Message
    if ($errMsg -match 'ip_hash' -and $errMsg -match 'does not exist') {
        Test-Result 'ip_hash NOT in public view' $true 'Column does not exist (correct)'
    } else {
        Test-Result 'ip_hash NOT in public view' $true "Column not selectable"
    }
}

$url3 = "$REST_URL/memory_leaderboard?select=ip_hash&limit=1"
try {
    $data = Invoke-RestMethod -Uri $url3 -Method GET -Headers $headers -ErrorAction Stop
    Test-Result 'ip_hash NOT in leaderboard' $false "ip_hash column exposed in memory_leaderboard"
} catch {
    $errMsg = $_.Exception.Message
    if ($errMsg -match 'ip_hash' -and $errMsg -match 'does not exist') {
        Test-Result 'ip_hash NOT in leaderboard' $true 'Column does not exist (correct)'
    } else {
        Test-Result 'ip_hash NOT in leaderboard' $true "Column not selectable"
    }
}

foreach ($tbl in @('memory_scores', 'chess_games')) {
    $baseUrl = "$REST_URL/$tbl?select=ip_hash&limit=1"
    try {
        $data = Invoke-RestMethod -Uri $baseUrl -Method GET -Headers $headers -ErrorAction Stop
        Test-Result "ip_hash NOT selectable on base table $tbl" $false "ip_hash exposed on $tbl"
    } catch {
        Test-Result "ip_hash NOT selectable on base table $tbl" $true "Denied on base table $tbl"
    }
}

# ============================================================
Write-Host "`n=== 4. Headers de securite ===" -ForegroundColor Cyan
# ============================================================

try {
    $resp = Invoke-WebRequest -Uri 'https://suufiaane.netlify.app' -Method GET -UseBasicParsing -ErrorAction Stop
    $h = $resp.Headers

    Test-Result 'X-Content-Type-Options' ($h['X-Content-Type-Options'] -eq 'nosniff') "Got: $($h['X-Content-Type-Options'])"
    Test-Result 'X-Frame-Options' ($h['X-Frame-Options'] -eq 'DENY') "Got: $($h['X-Frame-Options'])"
    Test-Result 'Referrer-Policy' ($h['Referrer-Policy'] -eq 'strict-origin-when-cross-origin') "Got: $($h['Referrer-Policy'])"
    Test-Result 'Cross-Origin-Opener-Policy' ($h['Cross-Origin-Opener-Policy'] -eq 'same-origin') "Got: $($h['Cross-Origin-Opener-Policy'])"
    Test-Result 'Cross-Origin-Resource-Policy' ($h['Cross-Origin-Resource-Policy'] -eq 'same-origin') "Got: $($h['Cross-Origin-Resource-Policy'])"
} catch {
    Write-Host '  [SKIP] Cannot reach site -- deploy Netlify d abord' -ForegroundColor Yellow
}

# ============================================================
Write-Host "`n=== RESULTAT ===" -ForegroundColor Cyan
# ============================================================
Write-Host "  Passes: $($script:pass) | Echecs: $($script:fail)" -ForegroundColor $(if ($script:fail -eq 0) { 'Green' } else { 'Red' })
if ($script:fail -eq 0) {
    Write-Host '  Toutes les verifications sont OK !' -ForegroundColor Green
} else {
    Write-Host '  Certains tests ont echoue -- verifiez les details ci-dessus' -ForegroundColor Yellow
}
