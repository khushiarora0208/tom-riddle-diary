Add-Type -AssemblyName System.Drawing

function Create-Icon([string]$path, [int]$size) {
    $bmp = New-Object System.Drawing.Bitmap $size, $size
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    
    # Enable high quality rendering
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBilinear
    
    # 1. Background
    $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 18, 8, 4))
    $g.FillRectangle($bgBrush, 0, 0, $size, $size)
    
    # 2. Golden Candle Aura (radial gradient simulated via concentric circles)
    $scale = $size / 192.0
    for ($i = 60; $i -gt 0; $i--) {
        $radius = ($i * 1.5) * $scale
        $alpha = [int](15 - ($i * 0.2))
        if ($alpha -lt 0) { $alpha = 0 }
        $glowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($alpha, 217, 119, 6)) # Amber
        $x = ($size / 2) - $radius
        $y = ($size / 2) - $radius
        $g.FillEllipse($glowBrush, $x, $y, ($radius * 2), ($radius * 2))
        $glowBrush.Dispose()
    }
    
    # 3. Outer golden border ring
    $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 217, 119, 6), (4.0 * $scale))
    $margin = 15.0 * $scale
    $g.DrawEllipse($borderPen, $margin, $margin, ($size - 2.0 * $margin), ($size - 2.0 * $margin))
    
    # 4. Draw a stylized Candle
    # Candle base / holder
    $holderBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 100, 100, 100)) # Grey iron base
    $holderX = ($size / 2) - (20.0 * $scale)
    $holderY = ($size / 2) + (25.0 * $scale)
    $holderWidth = 40.0 * $scale
    $holderHeight = 8.0 * $scale
    $g.FillRectangle($holderBrush, $holderX, $holderY, $holderWidth, $holderHeight)
    
    # Candle Wax Body (vibrant burgundy/parchment)
    $candleBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 180, 83, 9)) # Warm orange-brown wax
    $candleX = ($size / 2) - (10.0 * $scale)
    $candleY = ($size / 2) - (15.0 * $scale)
    $candleWidth = 20.0 * $scale
    $candleHeight = 40.0 * $scale
    $g.FillRectangle($candleBrush, $candleX, $candleY, $candleWidth, $candleHeight)
    
    # Wick
    $wickPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 0, 0, 0), (2.0 * $scale))
    $g.DrawLine($wickPen, [float]($size / 2), [float]($candleY), [float]($size / 2), [float]($candleY - 8.0 * $scale))
    
    # Flame (outer orange, inner yellow, white core)
    $flameX = ($size / 2)
    $flameY = $candleY - 8.0 * $scale
    
    # Flame outer
    $flameBrush1 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 245, 158, 11))
    $flamePoints1 = @(
        (New-Object System.Drawing.PointF($flameX, ($flameY - 20.0 * $scale))), # Tip
        (New-Object System.Drawing.PointF(($flameX - 8.0 * $scale), ($flameY - 8.0 * $scale))),
        (New-Object System.Drawing.PointF($flameX, $flameY)),
        (New-Object System.Drawing.PointF(($flameX + 8.0 * $scale), ($flameY - 8.0 * $scale)))
    )
    $g.FillPolygon($flameBrush1, $flamePoints1)
    
    # Flame inner
    $flameBrush2 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 253, 224, 71))
    $flamePoints2 = @(
        (New-Object System.Drawing.PointF($flameX, ($flameY - 14.0 * $scale))),
        (New-Object System.Drawing.PointF(($flameX - 4.0 * $scale), ($flameY - 6.0 * $scale))),
        (New-Object System.Drawing.PointF($flameX, $flameY)),
        (New-Object System.Drawing.PointF(($flameX + 4.0 * $scale), ($flameY - 6.0 * $scale)))
    )
    $g.FillPolygon($flameBrush2, $flamePoints2)
    
    # Save image
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    
    # Cleanup
    $bgBrush.Dispose()
    $borderPen.Dispose()
    $holderBrush.Dispose()
    $candleBrush.Dispose()
    $wickPen.Dispose()
    $flameBrush1.Dispose()
    $flameBrush2.Dispose()
    $bmp.Dispose()
    $g.Dispose()
    Write-Host "Created $path successfully."
}

# Create icons
Create-Icon "public/pwa-192x192.png" 192
Create-Icon "public/pwa-512x512.png" 512
Create-Icon "public/apple-touch-icon.png" 180
