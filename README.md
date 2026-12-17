# Codex Matrix

Turn your Windows 11 Codex window into a Matrix-style terminal with falling characters, a dark green palette and Fusion Pixel lettering. Click and type through the rain as usual. Choose rain alone or add a short intro you can skip with Esc.

This unofficial theme includes **Restore.cmd** to restore your saved appearance settings.

**[简体中文](#简体中文)** · **[AI installation guide / AI 安装指南](AI-INSTALL.md)**

![Optional opening sequence on a sample page](startup-preview.png)
![Digital rain over a sample input field](rain-preview.png)

Both previews use a demo page. Actual brightness and font rendering depend on the display and app version.

## Live controls

At **0% opacity**, the rain clears once and its drawing timer stops. Increasing opacity or resetting the controls resumes it unless the window is hidden, paused or using reduced motion. Other windows sharing these settings follow the change. This does not pause Codex tasks.

Press **Ctrl + Alt + M** to adjust density, speed and opacity. **Esc** closes the panel. Reset restores 100%, 100% and 26%. Pause applies to this window. Sliders sync between windows sharing the same local storage and persist there. Reduced motion takes priority.

## Install in one click

1. On Windows 11 x64, install the Microsoft Store build of Codex and start it once. Save work and quit it from the system tray.
2. Choose **Code → Download ZIP** on GitHub and extract the entire folder. Review the scripts before running them.
3. Double-click **Install.cmd** for rain only, or **Install-With-Intro.cmd** for rain with a brief opening animation. Press Esc to skip the intro. Reduced motion can suppress animation.
4. Use **Codex Matrix Rain** on the desktop for future launches. The official shortcut starts the app without the rain. If the app is already open, quit it fully and use the new shortcut again.

The first install needs internet access to download portable Node.js 24.24.0 and Python 3.13.12 from nodejs.org and python.org. Setup checks both ZIP files against pinned SHA-256 digests. It uses Windows PowerShell 5.1 with a process-only execution policy override. No global PATH or startup changes. Keep the extracted folder for Restore.cmd.

## What changes

| Item | Value |
| --- | --- |
| Background / text / accent | `#030603` / `#A9EBBA` / `#38D363` |
| UI, content and code | Fusion Pixel 12px Mono zh-Hant |
| Local scripts and runtimes | `%LOCALAPPDATA%\CodexMatrix` |
| Appearance snapshot | `%USERPROFILE%\.codex\matrix-original-appearance.json` or the configured CODEX_HOME |
| Font | Current user's Windows Fonts folder and HKCU font registration |

The launcher reapplies the theme to config.toml. It starts the Store app with a random loopback debugging port and uses the Chrome DevTools Protocol to draw a Canvas layer. It checks the port owner and tries to reconnect when the main view reloads. **Other programs on the same computer may access the running session through this port.** Use only on a trusted personal computer. Quit the app fully to close the port. The scripts do not patch app packages or upload your conversations.

## Restore and troubleshoot

- Quit Codex, double-click **Restore.cmd**, then start the official app. This restores the first saved appearance values and removes the managed shortcut. Font, runtime files and snapshot remain. If no longer needed, remove the dedicated CodexMatrix folder and uninstall the font in Windows Settings only if other apps do not need it.
- To turn off an enabled intro, delete `%LOCALAPPDATA%\CodexMatrix\intro.on`. The intro may finish before the window becomes visible.
- If rain disappears after an update or account switch, quit the app including the tray and launch the new shortcut again. Check startup conflicts and Windows animation preferences. If the app layout or package changes, the launcher may need an update.
- If downloads fail, check connectivity. Do not skip checksum verification. If a configuration edit fails, inspect the TOML syntax locally. Never post the complete configuration or login data.

## Source map

**[Setup](Setup.ps1)** installs dependencies and the shortcut. **[Launcher](Start-CodexMatrix.ps1)** locates the Store app. **[Theme editor](restore-theme.py)** checks that unrelated settings stay intact. **[Session controller](launch.mjs)** attaches the **[rain effect](matrix-effect.js)** and can render demo previews.

The bundled **[Fusion Pixel Font](https://github.com/TakWolf/fusion-pixel-font)** is the zh-Hant monospaced 12px face converted from WOFF2 to TTF. See **[OFL](font/OFL.txt)** and **[upstream notices](font/LICENSES)**.

---

## 简体中文

**不透明度调至 0%** 时，字符雨会清空画布并停止绘制计时。调高或重置即可恢复，隐藏、暂停或启用减少动态效果的窗口仍保持停止。共享设置的窗口同步生效，不影响 Codex 任务。

按 **Ctrl + Alt + M** 打开实时面板，调整密度、速度和透明度。按 **Esc** 关闭。重置会恢复到 100%、100%、26%。滑块设置保存在本机，在共享同一存储的窗口间同步。暂停只影响当前窗口。系统的减少动态效果设置优先。

让字符雨落在 Windows 11 版 Codex 的对话窗口里，搭配深绿配色和融合像素字体。动画不会挡住点击或输入。可以只开字符雨，也可以加一段按 Esc 即可跳过的开场动画。

这是非官方主题，附带 **Restore.cmd**，可恢复安装前保存的外观设置。上方两张图来自演示页面，实际亮度和字体效果取决于屏幕与应用版本。

### 一键安装

1. 使用 Windows 11 x64，安装微软商店版 Codex 并启动一次。保存工作，从系统托盘完全退出。
2. 在 GitHub 选择 **Code → Download ZIP**，完整解压。运行前请检查脚本。
3. 双击 **Install.cmd** 启用字符雨。喜欢开场动画可改用 **Install-With-Intro.cmd**。按 Esc 跳过开场，系统减少动态效果设置可能影响动画。
4. 以后从桌面 **Codex Matrix Rain** 启动。官方快捷方式不会加载字符雨。若 Codex 已在运行，请完全退出后再用新快捷方式启动。

首次安装需要联网，从 nodejs.org 和 python.org 下载便携版 Node.js 24.24.0 与 Python 3.13.12，并校验压缩包的 SHA-256。安装使用 Windows PowerShell 5.1，仅为当前进程临时调整脚本执行策略，不修改全局 PATH 或开机启动项。请保留解压目录以便还原。

### 安装内容和安全提示

- 背景、文字、强调色分别为 `#030603`、`#A9EBBA`、`#38D363`。界面、正文、代码使用 Fusion Pixel 12px Mono zh-Hant，字体安装到当前用户的 Windows 字体目录并在 HKCU 注册。
- 脚本和运行环境位于 `%LOCALAPPDATA%\CodexMatrix`。首次外观备份为 `%USERPROFILE%\.codex\matrix-original-appearance.json`，自定义 CODEX_HOME 时改用该目录。
- 启动器会重新应用 config.toml 中的配色，通过随机本机回环调试端口和 Chrome DevTools Protocol 加载 Canvas 动画，检查端口所属进程，并在主界面重新加载时尝试重连。**同一台电脑上的其他程序可能通过调试端口访问当前会话。** 请仅在可信的个人电脑上使用。完全退出应用后端口关闭。脚本不会修改官方安装包或上传聊天内容。

### 还原与排错

- 完全退出 Codex，双击 **Restore.cmd**，从官方入口重启。脚本会恢复首次备份的外观设置并移除本项目快捷方式。字体、运行环境和备份会保留。彻底移除时可删除专用的 CodexMatrix 目录，确认其他应用不需要该字体后再从 Windows 设置卸载字体。
- 删除 `%LOCALAPPDATA%\CodexMatrix\intro.on` 可关闭开场。窗口出现前动画可能已播放完毕。
- 切换账号或更新后字符雨消失时，检查系统托盘、开机启动项和系统动画设置，完全退出后用新快捷方式重启。应用结构变化可能需要更新启动器。
- 下载失败时检查网络，不要跳过校验。配置写入失败时请在本地检查 TOML 语法，切勿公开完整配置或登录信息。

### 源文件

**[安装程序](Setup.ps1)** 配置依赖和快捷方式，**[启动器](Start-CodexMatrix.ps1)** 定位商店版应用，**[主题编辑器](restore-theme.py)** 校验无关设置保持不变，**[会话控制器](launch.mjs)** 加载 **[字符雨动画](matrix-effect.js)** 并支持生成演示预览。

随附的 **[融合像素字体](https://github.com/TakWolf/fusion-pixel-font)** 为 zh-Hant 等宽 12px 字体，从 WOFF2 转为 TTF，详见 **[字体许可](font/OFL.txt)** 和 **[上游许可](font/LICENSES)**。
