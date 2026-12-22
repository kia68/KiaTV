package com.smarttv.freeiptv

import android.annotation.SuppressLint
import android.os.Bundle
import android.view.KeyEvent
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity

/**
 * Schlanker Wrapper für Android TV & Amazon Fire TV.
 * Lädt dasselbe gebaute Web-Bundle (dist/ -> assets/www/) wie Samsung Tizen
 * und schaltet CORS für alle M3U-Playlists & HLS-Streams frei.
 */
class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Verhindert, dass der TV-Bildschirm beim Live-Fernsehen in den Standby geht
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = true
            @Suppress("DEPRECATION")
            settings.allowUniversalAccessFromFileURLs = true
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            settings.cacheMode = WebSettings.LOAD_DEFAULT
            webViewClient = WebViewClient()
            addJavascriptInterface(AndroidTvBridge(this@MainActivity), "AndroidTvBridge")
            loadUrl("file:///android_asset/www/index.html")
        }
        setContentView(webView)
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_BACK -> {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 10009 }));",
                    null
                )
                return true
            }
            KeyEvent.KEYCODE_CHANNEL_UP -> {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 427 }));",
                    null
                )
                return true
            }
            KeyEvent.KEYCODE_CHANNEL_DOWN -> {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 428 }));",
                    null
                )
                return true
            }
        }
        return super.onKeyDown(keyCode, event)
    }
}

class AndroidTvBridge(private val activity: ComponentActivity) {
    @JavascriptInterface
    fun exitApp() {
        activity.runOnUiThread {
            activity.finishAffinity()
        }
    }
}
