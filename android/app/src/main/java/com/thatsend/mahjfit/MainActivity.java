package  com.thatsend.mahjfit;

import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /* NEWCODE: Remember last theme applied by the web app so resume/focus never flashes white DecorView */
    private int lastSystemBarColor = Color.TRANSPARENT;
    private Boolean lastIsDarkMode = null;
    /* NEWCODE */

    private void applyEdgeToEdge() {
        /* OLDCODE
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        OLDCODE */
        /* NEWCODE: Disable forced Android 10+ nav/status bar contrast scrim and keep DecorView/nav bar synced to the app theme */
        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(lastSystemBarColor);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }

        if (lastSystemBarColor != Color.TRANSPARENT) {
            window.getDecorView().setBackgroundColor(lastSystemBarColor);
        }

        if (lastIsDarkMode != null) {
            WindowInsetsControllerCompat insetsController =
                    WindowCompat.getInsetsController(window, window.getDecorView());
            insetsController.setAppearanceLightStatusBars(!lastIsDarkMode);
            insetsController.setAppearanceLightNavigationBars(!lastIsDarkMode);
        }
        /* NEWCODE */
    }

    /* NEWCODE: Initial OS-matching bar icon appearance before the WebView boots; ThemeState / SystemBars owns it afterwards */
    private void applyInitialBarAppearance() {
        boolean isDarkMode = (getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        lastIsDarkMode = isDarkMode;
        lastSystemBarColor = isDarkMode ? Color.parseColor("#14172B") : Color.parseColor("#FFFFFF");
        applyEdgeToEdge();
    }

    private void registerThemeBridge() {
        if (bridge == null || bridge.getWebView() == null) {
            return;
        }
        WebView webView = bridge.getWebView();
        webView.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void setSystemBarColor(final String hexColor, final boolean isDark) {
                runOnUiThread(() -> {
                    try {
                        int parsed = Color.parseColor(hexColor);
                        lastSystemBarColor = parsed;
                        lastIsDarkMode = isDark;
                        Window window = getWindow();
                        window.getDecorView().setBackgroundColor(parsed);
                        window.setStatusBarColor(Color.TRANSPARENT);
                        window.setNavigationBarColor(parsed);
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                            window.setStatusBarContrastEnforced(false);
                            window.setNavigationBarContrastEnforced(false);
                        }
                        if (bridge != null && bridge.getWebView() != null) {
                            bridge.getWebView().setBackgroundColor(parsed);
                        }
                        WindowInsetsControllerCompat insetsController =
                                WindowCompat.getInsetsController(window, window.getDecorView());
                        insetsController.setAppearanceLightStatusBars(!isDark);
                        insetsController.setAppearanceLightNavigationBars(!isDark);
                    } catch (IllegalArgumentException ignored) {
                        // Ignore malformed color values
                    }
                });
            }
        }, "MahjfitThemeBridge");
    }
    /* NEWCODE */

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applyInitialBarAppearance(); // NEWCODE
        registerThemeBridge(); // NEWCODE
    }

    @Override
    public void onStart() {
        super.onStart();
        applyEdgeToEdge();
    }
    @Override
    public void onResume() {
        super.onResume();
        applyEdgeToEdge();
    }

    /* OLDCODE: Do not overwrite app-selected theme bar style on resume/config changes; ThemeState syncs SystemBars.setStyle()
    @Override
    public void onConfigurationChanged(@NonNull Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        applyEdgeToEdge();
    }
    OLDCODE */

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyEdgeToEdge();
        }
    }
}