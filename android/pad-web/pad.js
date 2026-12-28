/* 数学保卫战 · 安卓平板运行时适配：返回键、长按菜单与手势防护。 */
(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.add('pad-app');

  // 棋盘和按钮不需要系统长按菜单、文字选择或拖拽图标。
  document.addEventListener('contextmenu', event => event.preventDefault(), true);
  document.addEventListener('dragstart', event => event.preventDefault(), true);
  document.addEventListener('selectstart', event => event.preventDefault(), true);

  // 某些 WebView 仍会对双指张开触发 gesture 事件；缩放已在原生层关闭，这里再兜底。
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(type => {
    document.addEventListener(type, event => event.preventDefault(), { passive: false });
  });

  // 出错时输出到控制台，便于用 logcat 排查；不影响游戏流程。
  window.addEventListener('error', event => {
    console.error('[MathGarden] ' + (event.message || 'script error') + ' @ ' + (event.filename || '?') + ':' + (event.lineno || 0));
  });
  window.addEventListener('unhandledrejection', event => {
    console.error('[MathGarden] unhandled rejection: ' + (event.reason && event.reason.message ? event.reason.message : event.reason));
  });

  /**
   * 原生返回键入口。返回 "handled" 表示这次返回已在页面内处理，返回 "root" 表示
   * 已经在地图营地，由原生层决定“再按一次退出”。
   * 优先级：关闭弹窗 → 返回营地（战斗/奇遇/乐园）→ 营地退出确认。
   */
  window.GardenBack = function () {
    try {
      const popup = document.getElementById('popup');
      if (popup && popup.open) {
        const dismiss = popup.querySelector('.dismiss');
        if (dismiss) {
          dismiss.click();
          return 'handled';
        }
        popup.dispatchEvent(new Event('cancel', { cancelable: true }));
        return 'handled';
      }
      const game = document.getElementById('game');
      if (!game) return 'root';
      // 出击动画或弹窗打开期间，页面本来就忽略了点击，这里也不要跳走。
      if (game.inert) return 'handled';
      const view = game.dataset.view || 'camp';
      if (view !== 'camp') {
        const home = document.querySelector('[data-action="home"]');
        if (home && !home.disabled) {
          home.click();
          return 'handled';
        }
      }
      return 'root';
    } catch (error) {
      console.error('[MathGarden] back handler failed: ' + error.message);
      return 'handled';
    }
  };

  window.GardenAndroid = Object.freeze({
    shell: 'pad-webview',
    version: '6.0.0-pad7'
  });
})();
