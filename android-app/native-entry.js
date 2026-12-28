// 把 Capacitor 的 Filesystem / Share 插件注册到 window.__nativePlugins，供无打包器的网页代码直接调用
import { registerPlugin } from '@capacitor/core';

const Filesystem = registerPlugin('Filesystem');
const Share = registerPlugin('Share');

window.__nativePlugins = { Filesystem, Share };
