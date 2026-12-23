(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // node_modules/@capacitor/core/dist/index.js
  var ExceptionCode, CapacitorException, getPlatformId, createCapacitor, initCapacitorGlobal, Capacitor, registerPlugin, WebPlugin, encode, decode, CapacitorCookiesPluginWeb, CapacitorCookies, readBlobAsBase64, normalizeHttpHeaders, buildUrlParams, buildRequestInit, CapacitorHttpPluginWeb, CapacitorHttp, SystemBarsStyle, SystemBarType, SystemBarsPluginWeb, SystemBars;
  var init_dist = __esm({
    "node_modules/@capacitor/core/dist/index.js"() {
      (function(ExceptionCode2) {
        ExceptionCode2["Unimplemented"] = "UNIMPLEMENTED";
        ExceptionCode2["Unavailable"] = "UNAVAILABLE";
      })(ExceptionCode || (ExceptionCode = {}));
      CapacitorException = class extends Error {
        constructor(message, code, data) {
          super(message);
          this.message = message;
          this.code = code;
          this.data = data;
        }
      };
      getPlatformId = (win) => {
        var _a, _b;
        if (win === null || win === void 0 ? void 0 : win.androidBridge) {
          return "android";
        } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
          return "ios";
        } else {
          return "web";
        }
      };
      createCapacitor = (win) => {
        const capCustomPlatform = win.CapacitorCustomPlatform || null;
        const cap = win.Capacitor || {};
        const Plugins = cap.Plugins = cap.Plugins || {};
        const getPlatform = () => {
          return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
        };
        const isNativePlatform = () => getPlatform() !== "web";
        const isPluginAvailable = (pluginName) => {
          const plugin = registeredPlugins.get(pluginName);
          if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
            return true;
          }
          if (getPluginHeader(pluginName)) {
            return true;
          }
          return false;
        };
        const getPluginHeader = (pluginName) => {
          var _a;
          return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
        };
        const handleError = (err) => win.console.error(err);
        const registeredPlugins = /* @__PURE__ */ new Map();
        const registerPlugin2 = (pluginName, jsImplementations = {}) => {
          const registeredPlugin = registeredPlugins.get(pluginName);
          if (registeredPlugin) {
            console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
            return registeredPlugin.proxy;
          }
          const platform = getPlatform();
          const pluginHeader = getPluginHeader(pluginName);
          let jsImplementation;
          const loadPluginImplementation = async () => {
            if (!jsImplementation && platform in jsImplementations) {
              jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
            } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
              jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
            }
            return jsImplementation;
          };
          const createPluginMethod = (impl, prop) => {
            var _a, _b;
            if (pluginHeader) {
              const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
              if (methodHeader) {
                if (methodHeader.rtype === "promise") {
                  return (options) => cap.nativePromise(pluginName, prop.toString(), options);
                } else {
                  return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
                }
              } else if (impl) {
                return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
              }
            } else if (impl) {
              return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
            } else {
              throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
            }
          };
          const createPluginMethodWrapper = (prop) => {
            let remove;
            const wrapper = (...args) => {
              const p = loadPluginImplementation().then((impl) => {
                const fn = createPluginMethod(impl, prop);
                if (fn) {
                  const p2 = fn(...args);
                  remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
                  return p2;
                } else {
                  throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
                }
              });
              if (prop === "addListener") {
                p.remove = async () => remove();
              }
              return p;
            };
            wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
            Object.defineProperty(wrapper, "name", {
              value: prop,
              writable: false,
              configurable: false
            });
            return wrapper;
          };
          const addListener = createPluginMethodWrapper("addListener");
          const removeListener = createPluginMethodWrapper("removeListener");
          const addListenerNative = (eventName, callback) => {
            const call = addListener({ eventName }, callback).then((callbackId) => callbackId);
            const remove = async () => {
              const callbackId = await call;
              await removeListener({
                eventName,
                callbackId
              });
            };
            const p = new Promise((resolve2) => call.then(() => resolve2({ remove })));
            p.remove = async () => {
              console.warn(`Using addListener() without 'await' is deprecated.`);
              await remove();
            };
            return p;
          };
          const proxy = new Proxy({}, {
            get(_, prop) {
              switch (prop) {
                // https://github.com/facebook/react/issues/20030
                case "$$typeof":
                  return void 0;
                case "toJSON":
                  return () => ({});
                case "addListener":
                  return pluginHeader ? addListenerNative : addListener;
                case "removeListener":
                  return removeListener;
                default:
                  return createPluginMethodWrapper(prop);
              }
            }
          });
          Plugins[pluginName] = proxy;
          registeredPlugins.set(pluginName, {
            name: pluginName,
            proxy,
            platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
          });
          return proxy;
        };
        if (!cap.convertFileSrc) {
          cap.convertFileSrc = (filePath) => filePath;
        }
        cap.getPlatform = getPlatform;
        cap.handleError = handleError;
        cap.isNativePlatform = isNativePlatform;
        cap.isPluginAvailable = isPluginAvailable;
        cap.registerPlugin = registerPlugin2;
        cap.Exception = CapacitorException;
        cap.DEBUG = !!cap.DEBUG;
        cap.isLoggingEnabled = !!cap.isLoggingEnabled;
        return cap;
      };
      initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
      Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
      registerPlugin = Capacitor.registerPlugin;
      WebPlugin = class {
        constructor() {
          this.listeners = {};
          this.retainedEventArguments = {};
          this.windowListeners = {};
        }
        addListener(eventName, listenerFunc) {
          let firstListener = false;
          const listeners = this.listeners[eventName];
          if (!listeners) {
            this.listeners[eventName] = [];
            firstListener = true;
          }
          this.listeners[eventName].push(listenerFunc);
          const windowListener = this.windowListeners[eventName];
          if (windowListener && !windowListener.registered) {
            this.addWindowListener(windowListener);
          }
          if (firstListener) {
            this.sendRetainedArgumentsForEvent(eventName);
          }
          const remove = async () => this.removeListener(eventName, listenerFunc);
          const p = Promise.resolve({ remove });
          return p;
        }
        async removeAllListeners() {
          this.listeners = {};
          for (const listener in this.windowListeners) {
            this.removeWindowListener(this.windowListeners[listener]);
          }
          this.windowListeners = {};
        }
        notifyListeners(eventName, data, retainUntilConsumed) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            if (retainUntilConsumed) {
              let args = this.retainedEventArguments[eventName];
              if (!args) {
                args = [];
              }
              args.push(data);
              this.retainedEventArguments[eventName] = args;
            }
            return;
          }
          listeners.forEach((listener) => listener(data));
        }
        hasListeners(eventName) {
          var _a;
          return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
        }
        registerWindowListener(windowEventName, pluginEventName) {
          this.windowListeners[pluginEventName] = {
            registered: false,
            windowEventName,
            pluginEventName,
            handler: (event) => {
              this.notifyListeners(pluginEventName, event);
            }
          };
        }
        unimplemented(msg = "not implemented") {
          return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
        }
        unavailable(msg = "not available") {
          return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
        }
        async removeListener(eventName, listenerFunc) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            return;
          }
          const index = listeners.indexOf(listenerFunc);
          if (index !== -1) {
            this.listeners[eventName].splice(index, 1);
          }
          if (!this.listeners[eventName].length) {
            this.removeWindowListener(this.windowListeners[eventName]);
          }
        }
        addWindowListener(handle) {
          window.addEventListener(handle.windowEventName, handle.handler);
          handle.registered = true;
        }
        removeWindowListener(handle) {
          if (!handle) {
            return;
          }
          window.removeEventListener(handle.windowEventName, handle.handler);
          handle.registered = false;
        }
        sendRetainedArgumentsForEvent(eventName) {
          const args = this.retainedEventArguments[eventName];
          if (!args) {
            return;
          }
          delete this.retainedEventArguments[eventName];
          args.forEach((arg) => {
            this.notifyListeners(eventName, arg);
          });
        }
      };
      encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
      decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
      CapacitorCookiesPluginWeb = class extends WebPlugin {
        async getCookies() {
          const cookies = document.cookie;
          const cookieMap = {};
          cookies.split(";").forEach((cookie) => {
            if (cookie.length <= 0)
              return;
            let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
            key = decode(key).trim();
            value = decode(value).trim();
            cookieMap[key] = value;
          });
          return cookieMap;
        }
        async setCookie(options) {
          try {
            const encodedKey = encode(options.key);
            const encodedValue = encode(options.value);
            const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
            const path = (options.path || "/").replace("path=", "");
            const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
            document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async deleteCookie(options) {
          try {
            document.cookie = `${options.key}=; Max-Age=0`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearCookies() {
          try {
            const cookies = document.cookie.split(";") || [];
            for (const cookie of cookies) {
              document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
            }
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearAllCookies() {
          try {
            await this.clearCookies();
          } catch (error) {
            return Promise.reject(error);
          }
        }
      };
      CapacitorCookies = registerPlugin("CapacitorCookies", {
        web: () => new CapacitorCookiesPluginWeb()
      });
      readBlobAsBase64 = async (blob) => new Promise((resolve2, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64String = reader.result;
          resolve2(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(blob);
      });
      normalizeHttpHeaders = (headers = {}) => {
        const originalKeys = Object.keys(headers);
        const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
        const normalized = loweredKeys.reduce((acc, key, index) => {
          acc[key] = headers[originalKeys[index]];
          return acc;
        }, {});
        return normalized;
      };
      buildUrlParams = (params, shouldEncode = true) => {
        if (!params)
          return null;
        const output = Object.entries(params).reduce((accumulator, entry) => {
          const [key, value] = entry;
          let encodedValue;
          let item;
          if (Array.isArray(value)) {
            item = "";
            value.forEach((str) => {
              encodedValue = shouldEncode ? encodeURIComponent(str) : str;
              item += `${key}=${encodedValue}&`;
            });
            item.slice(0, -1);
          } else {
            encodedValue = shouldEncode ? encodeURIComponent(value) : value;
            item = `${key}=${encodedValue}`;
          }
          return `${accumulator}&${item}`;
        }, "");
        return output.substr(1);
      };
      buildRequestInit = (options, extra = {}) => {
        const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
        const headers = normalizeHttpHeaders(options.headers);
        const type = headers["content-type"] || "";
        if (typeof options.data === "string") {
          output.body = options.data;
        } else if (type.includes("application/x-www-form-urlencoded")) {
          const params = new URLSearchParams();
          for (const [key, value] of Object.entries(options.data || {})) {
            params.set(key, value);
          }
          output.body = params.toString();
        } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
          const form = new FormData();
          if (options.data instanceof FormData) {
            options.data.forEach((value, key) => {
              form.append(key, value);
            });
          } else {
            for (const key of Object.keys(options.data)) {
              form.append(key, options.data[key]);
            }
          }
          output.body = form;
          const headers2 = new Headers(output.headers);
          headers2.delete("content-type");
          output.headers = headers2;
        } else if (type.includes("application/json") || typeof options.data === "object") {
          output.body = JSON.stringify(options.data);
        }
        return output;
      };
      CapacitorHttpPluginWeb = class extends WebPlugin {
        /**
         * Perform an Http request given a set of options
         * @param options Options to build the HTTP request
         */
        async request(options) {
          const requestInit = buildRequestInit(options, options.webFetchExtra);
          const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
          const url = urlParams ? `${options.url}?${urlParams}` : options.url;
          const response = await fetch(url, requestInit);
          const contentType = response.headers.get("content-type") || "";
          let { responseType = "text" } = response.ok ? options : {};
          if (contentType.includes("application/json")) {
            responseType = "json";
          }
          let data;
          let blob;
          switch (responseType) {
            case "arraybuffer":
            case "blob":
              blob = await response.blob();
              data = await readBlobAsBase64(blob);
              break;
            case "json":
              data = await response.json();
              break;
            case "document":
            case "text":
            default:
              data = await response.text();
          }
          const headers = {};
          response.headers.forEach((value, key) => {
            headers[key] = value;
          });
          return {
            data,
            headers,
            status: response.status,
            url: response.url
          };
        }
        /**
         * Perform an Http GET request given a set of options
         * @param options Options to build the HTTP request
         */
        async get(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
        }
        /**
         * Perform an Http POST request given a set of options
         * @param options Options to build the HTTP request
         */
        async post(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
        }
        /**
         * Perform an Http PUT request given a set of options
         * @param options Options to build the HTTP request
         */
        async put(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
        }
        /**
         * Perform an Http PATCH request given a set of options
         * @param options Options to build the HTTP request
         */
        async patch(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
        }
        /**
         * Perform an Http DELETE request given a set of options
         * @param options Options to build the HTTP request
         */
        async delete(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
        }
      };
      CapacitorHttp = registerPlugin("CapacitorHttp", {
        web: () => new CapacitorHttpPluginWeb()
      });
      (function(SystemBarsStyle2) {
        SystemBarsStyle2["Dark"] = "DARK";
        SystemBarsStyle2["Light"] = "LIGHT";
        SystemBarsStyle2["Default"] = "DEFAULT";
      })(SystemBarsStyle || (SystemBarsStyle = {}));
      (function(SystemBarType2) {
        SystemBarType2["StatusBar"] = "StatusBar";
        SystemBarType2["NavigationBar"] = "NavigationBar";
      })(SystemBarType || (SystemBarType = {}));
      SystemBarsPluginWeb = class extends WebPlugin {
        async setStyle() {
          this.unavailable("not available for web");
        }
        async setAnimation() {
          this.unavailable("not available for web");
        }
        async show() {
          this.unavailable("not available for web");
        }
        async hide() {
          this.unavailable("not available for web");
        }
      };
      SystemBars = registerPlugin("SystemBars", {
        web: () => new SystemBarsPluginWeb()
      });
    }
  });

  // node_modules/@capacitor-community/admob/dist/esm/consent/consent-status.enum.js
  var AdmobConsentStatus;
  var init_consent_status_enum = __esm({
    "node_modules/@capacitor-community/admob/dist/esm/consent/consent-status.enum.js"() {
      (function(AdmobConsentStatus2) {
        AdmobConsentStatus2["NOT_REQUIRED"] = "NOT_REQUIRED";
        AdmobConsentStatus2["OBTAINED"] = "OBTAINED";
        AdmobConsentStatus2["REQUIRED"] = "REQUIRED";
        AdmobConsentStatus2["UNKNOWN"] = "UNKNOWN";
      })(AdmobConsentStatus || (AdmobConsentStatus = {}));
    }
  });

  // node_modules/@capacitor-community/admob/dist/esm/consent/privacy-options-requirement-status.enum.js
  var PrivacyOptionsRequirementStatus;
  var init_privacy_options_requirement_status_enum = __esm({
    "node_modules/@capacitor-community/admob/dist/esm/consent/privacy-options-requirement-status.enum.js"() {
      (function(PrivacyOptionsRequirementStatus2) {
        PrivacyOptionsRequirementStatus2["NOT_REQUIRED"] = "NOT_REQUIRED";
        PrivacyOptionsRequirementStatus2["REQUIRED"] = "REQUIRED";
        PrivacyOptionsRequirementStatus2["UNKNOWN"] = "UNKNOWN";
      })(PrivacyOptionsRequirementStatus || (PrivacyOptionsRequirementStatus = {}));
    }
  });

  // node_modules/@capacitor-community/admob/dist/esm/web.js
  var web_exports = {};
  __export(web_exports, {
    AdMobWeb: () => AdMobWeb
  });
  var AdMobWeb;
  var init_web = __esm({
    "node_modules/@capacitor-community/admob/dist/esm/web.js"() {
      init_dist();
      init_consent_status_enum();
      init_privacy_options_requirement_status_enum();
      AdMobWeb = class extends WebPlugin {
        async initialize() {
          console.log("initialize");
        }
        async requestTrackingAuthorization() {
          console.log("requestTrackingAuthorization");
        }
        async trackingAuthorizationStatus() {
          return {
            status: "authorized"
          };
        }
        async requestConsentInfo(options) {
          console.log("requestConsentInfo", options);
          return {
            status: AdmobConsentStatus.REQUIRED,
            isConsentFormAvailable: true,
            canRequestAds: true,
            privacyOptionsRequirementStatus: PrivacyOptionsRequirementStatus.REQUIRED
          };
        }
        async showPrivacyOptionsForm() {
          console.log("showPrivacyOptionsForm");
        }
        async showConsentForm() {
          console.log("showConsentForm");
          return {
            status: AdmobConsentStatus.REQUIRED,
            canRequestAds: true,
            privacyOptionsRequirementStatus: PrivacyOptionsRequirementStatus.REQUIRED
          };
        }
        async resetConsentInfo() {
          console.log("resetConsentInfo");
        }
        async setApplicationMuted(options) {
          console.log("setApplicationMuted", options);
        }
        async setApplicationVolume(options) {
          console.log("setApplicationVolume", options);
        }
        async getAdaptiveBannerSize() {
          throw this.unavailable("Adaptive banner sizes are only available on iOS and Android");
        }
        async getBannerSize() {
          return { width: 0, height: 0 };
        }
        async prepareBanner(options) {
          console.log("prepareBanner", options);
        }
        async showBanner(options) {
          console.log("showBanner", options);
        }
        async hideBanner() {
          console.log("hideBanner");
        }
        async resumeBanner() {
          console.log("resumeBanner");
        }
        async removeBanner() {
          console.log("removeBanner");
        }
        async startNativeAdFeed() {
          throw new Error("Native ads are only available on iOS and Android");
        }
        async destroyNativeAdFeed(options) {
          console.log("destroyNativeAdFeed", options);
        }
        async loadNativeAd() {
          throw new Error("Native ads are only available on iOS and Android");
        }
        async updateNativeAdPlacements(options) {
          console.log("updateNativeAdPlacements", options);
        }
        async removeNativeAd(options) {
          console.log("removeNativeAd", options);
        }
        async prepareInterstitial(options) {
          console.log("prepareInterstitial", options);
          return {
            adUnitId: options.adId
          };
        }
        async showInterstitial(options) {
          console.log("showInterstitial", options);
        }
        async prepareRewardVideoAd(options) {
          console.log("prepareRewardVideoAd", options);
          return {
            adUnitId: options.adId
          };
        }
        async showRewardVideoAd(options) {
          console.log("showRewardVideoAd", options);
          return {
            type: "",
            amount: 0
          };
        }
        async prepareRewardInterstitialAd(options) {
          console.log("prepareRewardInterstitialAd", options);
          return {
            adUnitId: options.adId
          };
        }
        async showRewardInterstitialAd(options) {
          console.log("showRewardInterstitialAd", options);
          return {
            type: "",
            amount: 0
          };
        }
        async loadAppOpen(options) {
          console.log("loadAppOpen", options);
          return {
            adUnitId: options.adId
          };
        }
        async showAppOpen(options) {
          console.log("showAppOpen", options);
        }
        async isAppOpenLoaded() {
          return { value: false };
        }
        addListener(eventName, listenerFunc) {
          void listenerFunc;
          console.log("addListener", eventName);
          return Promise.resolve({ remove: () => Promise.resolve() });
        }
      };
    }
  });

  // node_modules/@capacitor/haptics/dist/esm/definitions.js
  var ImpactStyle, NotificationType;
  var init_definitions = __esm({
    "node_modules/@capacitor/haptics/dist/esm/definitions.js"() {
      (function(ImpactStyle2) {
        ImpactStyle2["Heavy"] = "HEAVY";
        ImpactStyle2["Medium"] = "MEDIUM";
        ImpactStyle2["Light"] = "LIGHT";
      })(ImpactStyle || (ImpactStyle = {}));
      (function(NotificationType2) {
        NotificationType2["Success"] = "SUCCESS";
        NotificationType2["Warning"] = "WARNING";
        NotificationType2["Error"] = "ERROR";
      })(NotificationType || (NotificationType = {}));
    }
  });

  // node_modules/@capacitor/haptics/dist/esm/web.js
  var web_exports2 = {};
  __export(web_exports2, {
    HapticsWeb: () => HapticsWeb
  });
  var HapticsWeb;
  var init_web2 = __esm({
    "node_modules/@capacitor/haptics/dist/esm/web.js"() {
      init_dist();
      init_definitions();
      HapticsWeb = class extends WebPlugin {
        constructor() {
          super(...arguments);
          this.selectionStarted = false;
        }
        async impact(options) {
          const pattern = this.patternForImpact(options === null || options === void 0 ? void 0 : options.style);
          this.vibrateWithPattern(pattern);
        }
        async notification(options) {
          const pattern = this.patternForNotification(options === null || options === void 0 ? void 0 : options.type);
          this.vibrateWithPattern(pattern);
        }
        async vibrate(options) {
          const duration = (options === null || options === void 0 ? void 0 : options.duration) || 300;
          this.vibrateWithPattern([duration]);
        }
        async selectionStart() {
          this.selectionStarted = true;
        }
        async selectionChanged() {
          if (this.selectionStarted) {
            this.vibrateWithPattern([70]);
          }
        }
        async selectionEnd() {
          this.selectionStarted = false;
        }
        patternForImpact(style = ImpactStyle.Heavy) {
          if (style === ImpactStyle.Medium) {
            return [43];
          } else if (style === ImpactStyle.Light) {
            return [20];
          }
          return [61];
        }
        patternForNotification(type = NotificationType.Success) {
          if (type === NotificationType.Warning) {
            return [30, 40, 30, 50, 60];
          } else if (type === NotificationType.Error) {
            return [27, 45, 50];
          }
          return [35, 65, 21];
        }
        vibrateWithPattern(pattern) {
          if (navigator.vibrate) {
            navigator.vibrate(pattern);
          } else {
            throw this.unavailable("Browser does not support the vibrate API");
          }
        }
      };
    }
  });

  // node_modules/@capacitor/share/dist/esm/web.js
  var web_exports3 = {};
  __export(web_exports3, {
    ShareWeb: () => ShareWeb
  });
  var ShareWeb;
  var init_web3 = __esm({
    "node_modules/@capacitor/share/dist/esm/web.js"() {
      init_dist();
      ShareWeb = class extends WebPlugin {
        async canShare() {
          if (typeof navigator === "undefined" || !navigator.share) {
            return { value: false };
          } else {
            return { value: true };
          }
        }
        async share(options) {
          if (typeof navigator === "undefined" || !navigator.share) {
            throw this.unavailable("Share API not available in this browser");
          }
          await navigator.share({
            title: options.title,
            text: options.text,
            url: options.url
          });
          return {};
        }
      };
    }
  });

  // node_modules/@capacitor/filesystem/dist/esm/definitions.js
  var Directory, Encoding;
  var init_definitions2 = __esm({
    "node_modules/@capacitor/filesystem/dist/esm/definitions.js"() {
      (function(Directory2) {
        Directory2["Documents"] = "DOCUMENTS";
        Directory2["Data"] = "DATA";
        Directory2["Library"] = "LIBRARY";
        Directory2["Cache"] = "CACHE";
        Directory2["External"] = "EXTERNAL";
        Directory2["ExternalStorage"] = "EXTERNAL_STORAGE";
        Directory2["ExternalCache"] = "EXTERNAL_CACHE";
        Directory2["LibraryNoCloud"] = "LIBRARY_NO_CLOUD";
        Directory2["Temporary"] = "TEMPORARY";
      })(Directory || (Directory = {}));
      (function(Encoding2) {
        Encoding2["UTF8"] = "utf8";
        Encoding2["ASCII"] = "ascii";
        Encoding2["UTF16"] = "utf16";
      })(Encoding || (Encoding = {}));
    }
  });

  // node_modules/@capacitor/filesystem/dist/esm/web.js
  var web_exports4 = {};
  __export(web_exports4, {
    FilesystemWeb: () => FilesystemWeb
  });
  function resolve(path) {
    const posix = path.split("/").filter((item) => item !== ".");
    const newPosix = [];
    posix.forEach((item) => {
      if (item === ".." && newPosix.length > 0 && newPosix[newPosix.length - 1] !== "..") {
        newPosix.pop();
      } else {
        newPosix.push(item);
      }
    });
    return newPosix.join("/");
  }
  function isPathParent(parent, children) {
    parent = resolve(parent);
    children = resolve(children);
    const pathsA = parent.split("/");
    const pathsB = children.split("/");
    return parent !== children && pathsA.every((value, index) => value === pathsB[index]);
  }
  var FilesystemWeb;
  var init_web4 = __esm({
    "node_modules/@capacitor/filesystem/dist/esm/web.js"() {
      init_dist();
      init_definitions2();
      FilesystemWeb = class _FilesystemWeb extends WebPlugin {
        constructor() {
          super(...arguments);
          this.DB_VERSION = 1;
          this.DB_NAME = "Disc";
          this._writeCmds = ["add", "put", "delete"];
          this.downloadFile = async (options) => {
            var _a, _b;
            const requestInit = buildRequestInit(options, options.webFetchExtra);
            const response = await fetch(options.url, requestInit);
            let blob;
            if (!options.progress)
              blob = await response.blob();
            else if (!(response === null || response === void 0 ? void 0 : response.body))
              blob = new Blob();
            else {
              const reader = response.body.getReader();
              let bytes = 0;
              const chunks = [];
              const contentType = response.headers.get("content-type");
              const contentLength = parseInt(response.headers.get("content-length") || "0", 10);
              while (true) {
                const { done, value } = await reader.read();
                if (done)
                  break;
                chunks.push(value);
                bytes += (value === null || value === void 0 ? void 0 : value.length) || 0;
                const status = {
                  url: options.url,
                  bytes,
                  contentLength
                };
                this.notifyListeners("progress", status);
              }
              const allChunks = new Uint8Array(bytes);
              let position = 0;
              for (const chunk of chunks) {
                if (typeof chunk === "undefined")
                  continue;
                allChunks.set(chunk, position);
                position += chunk.length;
              }
              blob = new Blob([allChunks.buffer], { type: contentType || void 0 });
            }
            const result = await this.writeFile({
              path: options.path,
              directory: (_a = options.directory) !== null && _a !== void 0 ? _a : void 0,
              recursive: (_b = options.recursive) !== null && _b !== void 0 ? _b : false,
              data: blob
            });
            return { path: result.uri, blob };
          };
        }
        readFileInChunks(_options, _callback) {
          throw this.unavailable("Method not implemented.");
        }
        async initDb() {
          if (this._db !== void 0) {
            return this._db;
          }
          if (!("indexedDB" in window)) {
            throw this.unavailable("This browser doesn't support IndexedDB");
          }
          return new Promise((resolve2, reject) => {
            const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);
            request.onupgradeneeded = _FilesystemWeb.doUpgrade;
            request.onsuccess = () => {
              this._db = request.result;
              resolve2(request.result);
            };
            request.onerror = () => reject(request.error);
            request.onblocked = () => {
              console.warn("db blocked");
            };
          });
        }
        static doUpgrade(event) {
          const eventTarget = event.target;
          const db = eventTarget.result;
          switch (event.oldVersion) {
            case 0:
            case 1:
            default: {
              if (db.objectStoreNames.contains("FileStorage")) {
                db.deleteObjectStore("FileStorage");
              }
              const store = db.createObjectStore("FileStorage", { keyPath: "path" });
              store.createIndex("by_folder", "folder");
            }
          }
        }
        async dbRequest(cmd, args) {
          const readFlag = this._writeCmds.indexOf(cmd) !== -1 ? "readwrite" : "readonly";
          return this.initDb().then((conn) => {
            return new Promise((resolve2, reject) => {
              const tx = conn.transaction(["FileStorage"], readFlag);
              const store = tx.objectStore("FileStorage");
              const req = store[cmd](...args);
              req.onsuccess = () => resolve2(req.result);
              req.onerror = () => reject(req.error);
            });
          });
        }
        async dbIndexRequest(indexName, cmd, args) {
          const readFlag = this._writeCmds.indexOf(cmd) !== -1 ? "readwrite" : "readonly";
          return this.initDb().then((conn) => {
            return new Promise((resolve2, reject) => {
              const tx = conn.transaction(["FileStorage"], readFlag);
              const store = tx.objectStore("FileStorage");
              const index = store.index(indexName);
              const req = index[cmd](...args);
              req.onsuccess = () => resolve2(req.result);
              req.onerror = () => reject(req.error);
            });
          });
        }
        getPath(directory, uriPath) {
          const cleanedUriPath = uriPath !== void 0 ? uriPath.replace(/^[/]+|[/]+$/g, "") : "";
          let fsPath = "";
          if (directory !== void 0)
            fsPath += "/" + directory;
          if (uriPath !== "")
            fsPath += "/" + cleanedUriPath;
          return fsPath;
        }
        async clear() {
          const conn = await this.initDb();
          const tx = conn.transaction(["FileStorage"], "readwrite");
          const store = tx.objectStore("FileStorage");
          store.clear();
        }
        /**
         * Read a file from disk
         * @param options options for the file read
         * @return a promise that resolves with the read file data result
         */
        async readFile(options) {
          const path = this.getPath(options.directory, options.path);
          const entry = await this.dbRequest("get", [path]);
          if (entry === void 0)
            throw Error("File does not exist.");
          return { data: entry.content ? entry.content : "" };
        }
        /**
         * Write a file to disk in the specified location on device
         * @param options options for the file write
         * @return a promise that resolves with the file write result
         */
        async writeFile(options) {
          const path = this.getPath(options.directory, options.path);
          let data = options.data;
          const encoding = options.encoding;
          const doRecursive = options.recursive;
          const occupiedEntry = await this.dbRequest("get", [path]);
          if (occupiedEntry && occupiedEntry.type === "directory")
            throw Error("The supplied path is a directory.");
          const parentPath = path.substr(0, path.lastIndexOf("/"));
          const parentEntry = await this.dbRequest("get", [parentPath]);
          if (parentEntry === void 0) {
            const subDirIndex = parentPath.indexOf("/", 1);
            if (subDirIndex !== -1) {
              const parentArgPath = parentPath.substr(subDirIndex);
              await this.mkdir({
                path: parentArgPath,
                directory: options.directory,
                recursive: doRecursive
              });
            }
          }
          if (!encoding && !(data instanceof Blob)) {
            data = data.indexOf(",") >= 0 ? data.split(",")[1] : data;
            if (!this.isBase64String(data))
              throw Error("The supplied data is not valid base64 content.");
          }
          const now = Date.now();
          const pathObj = {
            path,
            folder: parentPath,
            type: "file",
            size: data instanceof Blob ? data.size : data.length,
            ctime: now,
            mtime: now,
            content: data
          };
          await this.dbRequest("put", [pathObj]);
          return {
            uri: pathObj.path
          };
        }
        /**
         * Append to a file on disk in the specified location on device
         * @param options options for the file append
         * @return a promise that resolves with the file write result
         */
        async appendFile(options) {
          const path = this.getPath(options.directory, options.path);
          let data = options.data;
          const encoding = options.encoding;
          const parentPath = path.substr(0, path.lastIndexOf("/"));
          const now = Date.now();
          let ctime = now;
          const occupiedEntry = await this.dbRequest("get", [path]);
          if (occupiedEntry && occupiedEntry.type === "directory")
            throw Error("The supplied path is a directory.");
          const parentEntry = await this.dbRequest("get", [parentPath]);
          if (parentEntry === void 0) {
            const subDirIndex = parentPath.indexOf("/", 1);
            if (subDirIndex !== -1) {
              const parentArgPath = parentPath.substr(subDirIndex);
              await this.mkdir({
                path: parentArgPath,
                directory: options.directory,
                recursive: true
              });
            }
          }
          if (!encoding && !this.isBase64String(data))
            throw Error("The supplied data is not valid base64 content.");
          if (occupiedEntry !== void 0) {
            if (occupiedEntry.content instanceof Blob) {
              throw Error("The occupied entry contains a Blob object which cannot be appended to.");
            }
            if (occupiedEntry.content !== void 0 && !encoding) {
              data = btoa(atob(occupiedEntry.content) + atob(data));
            } else {
              data = occupiedEntry.content + data;
            }
            ctime = occupiedEntry.ctime;
          }
          const pathObj = {
            path,
            folder: parentPath,
            type: "file",
            size: data.length,
            ctime,
            mtime: now,
            content: data
          };
          await this.dbRequest("put", [pathObj]);
        }
        /**
         * Delete a file from disk
         * @param options options for the file delete
         * @return a promise that resolves with the deleted file data result
         */
        async deleteFile(options) {
          const path = this.getPath(options.directory, options.path);
          const entry = await this.dbRequest("get", [path]);
          if (entry === void 0)
            throw Error("File does not exist.");
          const entries = await this.dbIndexRequest("by_folder", "getAllKeys", [IDBKeyRange.only(path)]);
          if (entries.length !== 0)
            throw Error("Folder is not empty.");
          await this.dbRequest("delete", [path]);
        }
        /**
         * Create a directory.
         * @param options options for the mkdir
         * @return a promise that resolves with the mkdir result
         */
        async mkdir(options) {
          const path = this.getPath(options.directory, options.path);
          const doRecursive = options.recursive;
          const parentPath = path.substr(0, path.lastIndexOf("/"));
          const depth = (path.match(/\//g) || []).length;
          const parentEntry = await this.dbRequest("get", [parentPath]);
          const occupiedEntry = await this.dbRequest("get", [path]);
          if (depth === 1)
            throw Error("Cannot create Root directory");
          if (occupiedEntry !== void 0)
            throw Error("Current directory does already exist.");
          if (!doRecursive && depth !== 2 && parentEntry === void 0)
            throw Error("Parent directory must exist");
          if (doRecursive && depth !== 2 && parentEntry === void 0) {
            const parentArgPath = parentPath.substr(parentPath.indexOf("/", 1));
            await this.mkdir({
              path: parentArgPath,
              directory: options.directory,
              recursive: doRecursive
            });
          }
          const now = Date.now();
          const pathObj = {
            path,
            folder: parentPath,
            type: "directory",
            size: 0,
            ctime: now,
            mtime: now
          };
          await this.dbRequest("put", [pathObj]);
        }
        /**
         * Remove a directory
         * @param options the options for the directory remove
         */
        async rmdir(options) {
          const { path, directory, recursive } = options;
          const fullPath = this.getPath(directory, path);
          const entry = await this.dbRequest("get", [fullPath]);
          if (entry === void 0)
            throw Error("Folder does not exist.");
          if (entry.type !== "directory")
            throw Error("Requested path is not a directory");
          const readDirResult = await this.readdir({ path, directory });
          if (readDirResult.files.length !== 0 && !recursive)
            throw Error("Folder is not empty");
          for (const entry2 of readDirResult.files) {
            const entryPath = `${path}/${entry2.name}`;
            const entryObj = await this.stat({ path: entryPath, directory });
            if (entryObj.type === "file") {
              await this.deleteFile({ path: entryPath, directory });
            } else {
              await this.rmdir({ path: entryPath, directory, recursive });
            }
          }
          await this.dbRequest("delete", [fullPath]);
        }
        /**
         * Return a list of files from the directory (not recursive)
         * @param options the options for the readdir operation
         * @return a promise that resolves with the readdir directory listing result
         */
        async readdir(options) {
          const path = this.getPath(options.directory, options.path);
          const entry = await this.dbRequest("get", [path]);
          if (options.path !== "" && entry === void 0)
            throw Error("Folder does not exist.");
          const entries = await this.dbIndexRequest("by_folder", "getAllKeys", [IDBKeyRange.only(path)]);
          const files = await Promise.all(entries.map(async (e) => {
            let subEntry = await this.dbRequest("get", [e]);
            if (subEntry === void 0) {
              subEntry = await this.dbRequest("get", [e + "/"]);
            }
            return {
              name: e.substring(path.length + 1),
              type: subEntry.type,
              size: subEntry.size,
              ctime: subEntry.ctime,
              mtime: subEntry.mtime,
              uri: subEntry.path
            };
          }));
          return { files };
        }
        /**
         * Return full File URI for a path and directory
         * @param options the options for the stat operation
         * @return a promise that resolves with the file stat result
         */
        async getUri(options) {
          const path = this.getPath(options.directory, options.path);
          let entry = await this.dbRequest("get", [path]);
          if (entry === void 0) {
            entry = await this.dbRequest("get", [path + "/"]);
          }
          return {
            uri: (entry === null || entry === void 0 ? void 0 : entry.path) || path
          };
        }
        /**
         * Return data about a file
         * @param options the options for the stat operation
         * @return a promise that resolves with the file stat result
         */
        async stat(options) {
          const path = this.getPath(options.directory, options.path);
          let entry = await this.dbRequest("get", [path]);
          if (entry === void 0) {
            entry = await this.dbRequest("get", [path + "/"]);
          }
          if (entry === void 0)
            throw Error("Entry does not exist.");
          return {
            name: entry.path.substring(path.length + 1),
            type: entry.type,
            size: entry.size,
            ctime: entry.ctime,
            mtime: entry.mtime,
            uri: entry.path
          };
        }
        /**
         * Rename a file or directory
         * @param options the options for the rename operation
         * @return a promise that resolves with the rename result
         */
        async rename(options) {
          await this._copy(options, true);
          return;
        }
        /**
         * Copy a file or directory
         * @param options the options for the copy operation
         * @return a promise that resolves with the copy result
         */
        async copy(options) {
          return this._copy(options, false);
        }
        async requestPermissions() {
          return { publicStorage: "granted" };
        }
        async checkPermissions() {
          return { publicStorage: "granted" };
        }
        /**
         * Function that can perform a copy or a rename
         * @param options the options for the rename operation
         * @param doRename whether to perform a rename or copy operation
         * @return a promise that resolves with the result
         */
        async _copy(options, doRename = false) {
          let { toDirectory } = options;
          const { to, from, directory: fromDirectory } = options;
          if (!to || !from) {
            throw Error("Both to and from must be provided");
          }
          if (!toDirectory) {
            toDirectory = fromDirectory;
          }
          const fromPath = this.getPath(fromDirectory, from);
          const toPath = this.getPath(toDirectory, to);
          if (fromPath === toPath) {
            return {
              uri: toPath
            };
          }
          if (isPathParent(fromPath, toPath)) {
            throw Error("To path cannot contain the from path");
          }
          let toObj;
          try {
            toObj = await this.stat({
              path: to,
              directory: toDirectory
            });
          } catch (e) {
            const toPathComponents = to.split("/");
            toPathComponents.pop();
            const toPath2 = toPathComponents.join("/");
            if (toPathComponents.length > 0) {
              const toParentDirectory = await this.stat({
                path: toPath2,
                directory: toDirectory
              });
              if (toParentDirectory.type !== "directory") {
                throw new Error("Parent directory of the to path is a file");
              }
            }
          }
          if (toObj && toObj.type === "directory") {
            throw new Error("Cannot overwrite a directory with a file");
          }
          const fromObj = await this.stat({
            path: from,
            directory: fromDirectory
          });
          const updateTime = async (path, ctime2, mtime) => {
            const fullPath = this.getPath(toDirectory, path);
            const entry = await this.dbRequest("get", [fullPath]);
            entry.ctime = ctime2;
            entry.mtime = mtime;
            await this.dbRequest("put", [entry]);
          };
          const ctime = fromObj.ctime ? fromObj.ctime : Date.now();
          switch (fromObj.type) {
            // The "from" object is a file
            case "file": {
              const file = await this.readFile({
                path: from,
                directory: fromDirectory
              });
              if (doRename) {
                await this.deleteFile({
                  path: from,
                  directory: fromDirectory
                });
              }
              let encoding;
              if (!(file.data instanceof Blob) && !this.isBase64String(file.data)) {
                encoding = Encoding.UTF8;
              }
              const writeResult = await this.writeFile({
                path: to,
                directory: toDirectory,
                data: file.data,
                encoding
              });
              if (doRename) {
                await updateTime(to, ctime, fromObj.mtime);
              }
              return writeResult;
            }
            case "directory": {
              if (toObj) {
                throw Error("Cannot move a directory over an existing object");
              }
              try {
                await this.mkdir({
                  path: to,
                  directory: toDirectory,
                  recursive: false
                });
                if (doRename) {
                  await updateTime(to, ctime, fromObj.mtime);
                }
              } catch (e) {
              }
              const contents = (await this.readdir({
                path: from,
                directory: fromDirectory
              })).files;
              for (const filename of contents) {
                await this._copy({
                  from: `${from}/${filename.name}`,
                  to: `${to}/${filename.name}`,
                  directory: fromDirectory,
                  toDirectory
                }, doRename);
              }
              if (doRename) {
                await this.rmdir({
                  path: from,
                  directory: fromDirectory
                });
              }
            }
          }
          return {
            uri: toPath
          };
        }
        isBase64String(str) {
          try {
            return btoa(atob(str)) == str;
          } catch (err) {
            return false;
          }
        }
      };
      FilesystemWeb._debug = true;
    }
  });

  // node_modules/@capacitor/preferences/dist/esm/web.js
  var web_exports5 = {};
  __export(web_exports5, {
    PreferencesWeb: () => PreferencesWeb
  });
  var PreferencesWeb;
  var init_web5 = __esm({
    "node_modules/@capacitor/preferences/dist/esm/web.js"() {
      init_dist();
      PreferencesWeb = class extends WebPlugin {
        constructor() {
          super(...arguments);
          this.group = "CapacitorStorage";
        }
        async configure({ group }) {
          if (typeof group === "string") {
            this.group = group;
          }
        }
        async get(options) {
          const value = this.impl.getItem(this.applyPrefix(options.key));
          return { value };
        }
        async set(options) {
          this.impl.setItem(this.applyPrefix(options.key), options.value);
        }
        async remove(options) {
          this.impl.removeItem(this.applyPrefix(options.key));
        }
        async keys() {
          const keys = this.rawKeys().map((k) => k.substring(this.prefix.length));
          return { keys };
        }
        async clear() {
          for (const key of this.rawKeys()) {
            this.impl.removeItem(key);
          }
        }
        async migrate() {
          var _a;
          const migrated = [];
          const existing = [];
          const oldprefix = "_cap_";
          const keys = Object.keys(this.impl).filter((k) => k.indexOf(oldprefix) === 0);
          for (const oldkey of keys) {
            const key = oldkey.substring(oldprefix.length);
            const value = (_a = this.impl.getItem(oldkey)) !== null && _a !== void 0 ? _a : "";
            const { value: currentValue } = await this.get({ key });
            if (typeof currentValue === "string") {
              existing.push(key);
            } else {
              await this.set({ key, value });
              migrated.push(key);
            }
          }
          return { migrated, existing };
        }
        async removeOld() {
          const oldprefix = "_cap_";
          const keys = Object.keys(this.impl).filter((k) => k.indexOf(oldprefix) === 0);
          for (const oldkey of keys) {
            this.impl.removeItem(oldkey);
          }
        }
        get impl() {
          return window.localStorage;
        }
        get prefix() {
          return this.group === "NativeStorage" ? "" : `${this.group}.`;
        }
        rawKeys() {
          return Object.keys(this.impl).filter((k) => k.indexOf(this.prefix) === 0);
        }
        applyPrefix(key) {
          return this.prefix + key;
        }
      };
    }
  });

  // node_modules/@capacitor/app/dist/esm/web.js
  var web_exports6 = {};
  __export(web_exports6, {
    AppWeb: () => AppWeb
  });
  var AppWeb;
  var init_web6 = __esm({
    "node_modules/@capacitor/app/dist/esm/web.js"() {
      init_dist();
      AppWeb = class extends WebPlugin {
        constructor() {
          super();
          this.handleVisibilityChange = () => {
            const data = {
              isActive: document.hidden !== true
            };
            this.notifyListeners("appStateChange", data);
            if (document.hidden) {
              this.notifyListeners("pause", null);
            } else {
              this.notifyListeners("resume", null);
            }
          };
          document.addEventListener("visibilitychange", this.handleVisibilityChange, false);
        }
        exitApp() {
          throw this.unimplemented("Not implemented on web.");
        }
        async getInfo() {
          throw this.unimplemented("Not implemented on web.");
        }
        async getLaunchUrl() {
          return { url: "" };
        }
        async getState() {
          return { isActive: document.hidden !== true };
        }
        async minimizeApp() {
          throw this.unimplemented("Not implemented on web.");
        }
        async toggleBackButtonHandler() {
          throw this.unimplemented("Not implemented on web.");
        }
        async getAppLanguage() {
          return {
            value: navigator.language.split("-")[0].toLowerCase()
          };
        }
      };
    }
  });

  // node_modules/@capacitor/splash-screen/dist/esm/web.js
  var web_exports7 = {};
  __export(web_exports7, {
    SplashScreenWeb: () => SplashScreenWeb
  });
  var SplashScreenWeb;
  var init_web7 = __esm({
    "node_modules/@capacitor/splash-screen/dist/esm/web.js"() {
      init_dist();
      SplashScreenWeb = class extends WebPlugin {
        async show(_options) {
          return void 0;
        }
        async hide(_options) {
          return void 0;
        }
      };
    }
  });

  // src/icerik.js
  var YEMEK = {
    sarma: { ad: "Yaprak sarma", c: "rulo", n: 5, a: 3.4, kedi: 0, renk: ["#637841", "#8fa25d", "#374424"] },
    lahana: { ad: "Lahana sarması", c: "rulo", n: 4, a: 3.8, kedi: 0, renk: ["#c0bd83", "#dedcae", "#8b8851"] },
    biber: { ad: "Biber dolması", c: "dolma", n: 3, a: 5.2, kedi: 0, renk: ["#739549", "#98b468", "#445f2d"] },
    kofte: { ad: "Kuru köfte", c: "kofte", n: 4, a: 4.4, kedi: 1, renk: ["#865339", "#a9724e", "#4d2b17"] },
    tavuk: { ad: "Fırın tavuk", c: "but", n: 3, a: 5.4, kedi: 1, renk: ["#be7c42", "#daa566", "#7a4822"] },
    borek: { ad: "Peynirli börek", c: "dilim", n: 4, a: 4.6, kedi: 1, renk: ["#d2a863", "#eacf97", "#9f6e32"] },
    gozleme: { ad: "Gözleme", c: "ucgen", n: 4, a: 4.3, kedi: 1, renk: ["#e2cc9f", "#f4e4c4", "#a37b4b"] },
    mercimek: { ad: "Mercimek çorbası", c: "corba", n: 3, a: 4, kedi: 0, renk: ["#cd8d4b", "#e0ab68", "#ad622b"] },
    tarhana: { ad: "Tarhana çorbası", c: "corba", n: 3, a: 4, kedi: 0, renk: ["#bf6e4f", "#d78f69", "#8d422b"] },
    fasulye: { ad: "Kuru fasulye", c: "corba", n: 4, a: 4.6, kedi: 0, renk: ["#b75d3f", "#d08662", "#863a25"], tane: "#ede0c3" },
    pilav: { ad: "Tereyağlı pilav", c: "tepe", n: 4, a: 4.2, kedi: 1, renk: ["#f2ebd7", "#fdf9f2", "#c5b690"], tane: "#c89a55" },
    manti: { ad: "Mantı", c: "corba", n: 4, a: 4.8, kedi: 1, renk: ["#f5f0e6", "#ffffff", "#cac0a9"], tane: "#dec497", sos: "#bc4a36" },
    menemen: { ad: "Menemen", c: "tava", n: 3, a: 3.9, kedi: 1, renk: ["#ce6649", "#e2be63", "#9e3e23"] },
    simit: { ad: "Simit", c: "halka", n: 3, a: 3.8, kedi: 0, renk: ["#ac6f3d", "#ca945e", "#6d401e"] },
    pogaca: { ad: "Poğaça", c: "top", n: 4, a: 4, kedi: 1, renk: ["#d0a264", "#e8c68b", "#9a682f"], susam: 1 },
    baklava: { ad: "Baklava", c: "baklava", n: 5, a: 4.4, kedi: 0, tatli: 1, renk: ["#c89a51", "#e2bf77", "#8e6221"], ustu: "#81a24a" },
    revani: { ad: "Revani", c: "dilim", n: 4, a: 4.6, kedi: 0, tatli: 1, renk: ["#d6af5b", "#eed286", "#a57a29"], ustu: "#fdf9f2" },
    sutlac: { ad: "Fırın sütlaç", c: "corba", n: 3, a: 4.2, kedi: 1, tatli: 1, renk: ["#f3ead7", "#fdf9f2", "#c3b08d"], yanik: 1 },
    lokum: { ad: "Bayram lokumu", c: "lokum", n: 5, a: 2.6, kedi: 0, tatli: 1, renk: ["#e39bac", "#f8cad3", "#b87083"] },
    kurabiye: { ad: "Un kurabiyesi", c: "kofte", n: 4, a: 3.4, kedi: 0, tatli: 1, renk: ["#ecddbf", "#fbf3e0", "#bca57a"], pudra: 1 },
    karpuz: { ad: "Karpuz", c: "karpuz", n: 4, a: 2.4, kedi: 0, tatli: 1, renk: ["#d65d5b", "#ed887f", "#3b7845"] },
    kestane: { ad: "Kestane", c: "top", n: 5, a: 2.8, kedi: 0, tatli: 1, renk: ["#6b4129", "#956141", "#351e10"], catlak: 1 },
    // Karadeniz
    hamsi: { ad: "Hamsi tava", c: "balik", n: 5, a: 3.4, kedi: 1, renk: ["#ca9c5e", "#e3c086", "#707e88"] },
    muhlama: { ad: "Muhlama", c: "tava", n: 4, a: 5.4, kedi: 1, renk: ["#deb959", "#efd88d", "#b38329"] },
    misir: { ad: "Mısır ekmeği", c: "dilim", n: 4, a: 4.2, kedi: 0, renk: ["#d7b357", "#eed383", "#a67d27"] },
    karalahana: { ad: "Kara lahana çorbası", c: "corba", n: 3, a: 4, kedi: 0, renk: ["#627e4a", "#859f65", "#3b4f2a"], tane: "#d5ba6b" },
    lazboregi: { ad: "Laz böreği", c: "dilim", n: 4, a: 5, kedi: 1, tatli: 1, renk: ["#d5b26d", "#f4dfae", "#9f7632"], ustu: "#fdf9f2" },
    // Ege
    enginar: { ad: "Zeytinyağlı enginar", c: "enginar", n: 3, a: 3.4, kedi: 0, renk: ["#c4c892", "#e3e5bc", "#8a8f55"] },
    otkavurma: { ad: "Ot kavurma", c: "tepe", n: 4, a: 2.8, kedi: 0, renk: ["#577b46", "#7da162", "#324d27"], tane: "#e4dfc8" },
    cicek: { ad: "Kabak çiçeği dolması", c: "cicek", n: 4, a: 3.4, kedi: 0, renk: ["#dcaf4f", "#edcf7c", "#73904e"] },
    boyoz: { ad: "Boyoz", c: "top", n: 4, a: 4.4, kedi: 1, renk: ["#c9975b", "#e4bc81", "#925e2c"], kat: 1 },
    lokma: { ad: "Lokma", c: "top", n: 5, a: 3.4, kedi: 0, tatli: 1, renk: ["#be7d40", "#daa363", "#814d1f"], serbet: 1 },
    // Antep
    lahmacun: { ad: "Lahmacun", c: "lahmacun", n: 4, a: 4.6, kedi: 1, renk: ["#be5f41", "#d88d69", "#ddc195"] },
    kebap: { ad: "Adana kebap", c: "sis", n: 4, a: 5.4, kedi: 1, renk: ["#89492f", "#b06948", "#512514"] },
    iclikofte: { ad: "İçli köfte", c: "icli", n: 4, a: 5, kedi: 1, renk: ["#ac703f", "#cb9868", "#703f1d"] },
    kunefe: { ad: "Künefe", c: "tava", n: 4, a: 5.4, kedi: 0, tatli: 1, renk: ["#cc8b48", "#e4b36d", "#965923"], fistik: 1 },
    katmer: { ad: "Katmer", c: "dilim", n: 4, a: 5.2, kedi: 0, tatli: 1, renk: ["#debf88", "#f6e7c6", "#a17943"], ustu: "#81a24a" },
    // İstanbul
    kis: { ad: "Pırasalı kiş", c: "ucgen", n: 3, a: 4.6, kedi: 1, renk: ["#ddc47d", "#f6eab9", "#a47c39"], kisli: 1 },
    kinoa: { ad: "Kinoa salatası", c: "tepe", n: 4, a: 2.8, kedi: 0, renk: ["#ded0ac", "#f6edd5", "#ab9770"], tane: "#b64b43" },
    avokado: { ad: "Avokadolu tost", c: "tost", n: 3, a: 3.8, kedi: 0, renk: ["#9bb160", "#c0d188", "#a17041"] },
    somon: { ad: "Somon", c: "somon", n: 3, a: 4.2, kedi: 1, renk: ["#df9274", "#f2bca3", "#b96a4d"] },
    makaron: { ad: "Makaron", c: "makaron", n: 5, a: 2.8, kedi: 0, tatli: 1, renk: ["#eaafc1", "#fad8e1", "#c28295"] },
    cheesecake: { ad: "Frambuazlı cheesecake", c: "ucgen", n: 3, a: 5.4, kedi: 1, tatli: 1, renk: ["#faf0d7", "#cf5b72", "#bc9c6a"], kek: 1 }
  };
  var BABAANNE = [
    {
      id: "fatma",
      ad: "Fatma Babaanne",
      yer: "Kırşehir",
      fiyat: 0,
      tanim: "Sofrası kalabalık, yüreği geniş. Kepçesi de öyle.",
      ozellik: "Her torunun ilk sofrası",
      hiz: 1,
      kurnaz: 0.16,
      agirlik: 1,
      altin: 1,
      hafiza: 7,
      menu: ["sarma", "kofte", "mercimek", "tarhana", "pilav", "borek", "biber", "fasulye", "gozleme", "manti", "tavuk", "menemen", "pogaca", "baklava", "revani", "sutlac", "kurabiye", "karpuz"]
    },
    {
      id: "hatce",
      ad: "Hatçe Nine",
      yer: "Rize",
      fiyat: 120,
      tanim: "Çayı demli, eli çabuk. Tencereye bakıp dönmesi bir olur.",
      ozellik: "Çok hızlı döner, altını bol",
      hiz: 1.28,
      kurnaz: 0.14,
      agirlik: 0.94,
      altin: 1.4,
      hafiza: 7,
      menu: ["hamsi", "muhlama", "misir", "karalahana", "lazboregi", "lahana", "hamsi", "pilav", "simit", "sutlac", "kestane"]
    },
    {
      id: "nazife",
      ad: "Nazife Nine",
      yer: "Ayvalık",
      fiyat: 260,
      tanim: "Yemekleri hafif, gözü keskin. Dönmüş gibi yapmayı sever.",
      ozellik: "Hafif yemek, bol numara. Kedi ot yemez",
      hiz: 1.04,
      kurnaz: 0.36,
      agirlik: 0.86,
      altin: 1.5,
      hafiza: 8,
      menu: ["enginar", "otkavurma", "cicek", "boyoz", "sarma", "lokma", "biber", "hamsi", "gozleme", "karpuz", "borek"]
    },
    {
      id: "zekiye",
      ad: "Zekiye Ebe",
      yer: "Antep",
      fiyat: 480,
      tanim: "Baklavasız sofradan kimseyi kaldırmamış.",
      ozellik: "Çok ağır sofra, iki kat altın",
      hiz: 0.98,
      kurnaz: 0.2,
      agirlik: 1.16,
      altin: 2.1,
      hafiza: 8,
      menu: ["lahmacun", "kebap", "iclikofte", "baklava", "kunefe", "katmer", "biber", "manti", "mercimek", "pilav", "baklava"]
    },
    {
      id: "nevin",
      ad: "Nevin Hanım",
      yer: "Nişantaşı",
      fiyat: 800,
      tanim: '"Bana babaanne deme şekerim." Hiçbir bahaneyi unutmaz.',
      ozellik: "Bahaneleri unutmaz, telefonu hiç susmaz",
      hiz: 1.12,
      kurnaz: 0.26,
      agirlik: 1,
      altin: 2.4,
      hafiza: 14,
      menu: ["kis", "kinoa", "avokado", "somon", "makaron", "cheesecake", "sarma", "mercimek", "borek", "enginar"]
    }
  ];
  var BAHANE = [
    "Elinize sağlık, doydum",
    "Diş hekiminden geldim",
    "Evde de yedim",
    "Birazdan yiyeceğim",
    "Tuzu damağımda kaldı",
    "Spora başladım",
    "Yarına kalsın, çok güzel",
    "Eve götürsem olur mu?",
    "Sınavım var, uykum gelir",
    "Üstüme çok yedim",
    "Kemerim izin vermiyor",
    "Dedeme verelim",
    "Fotoğrafını çekeyim önce",
    "Midem dinlensin azıcık",
    "Çayla yerim onu",
    "Tarifini alayım önce",
    "Yolda simit yemiştim",
    "Bir su içeyim önce",
    "Az önce iki tabak yedim",
    "Nefes alayım babaanne",
    "Annem kızar sonra",
    "Tatlıya yer ayırıyorum",
    "Dilimi ısırdım",
    "Otobüse yetişeceğim",
    "Bunu misafire saklayalım",
    "Çok sıcak, soğusun",
    "Hıçkırık tuttu",
    "Göz hakkı komşunun olsun",
    "Kaşığım yere düştü",
    "Doktor az az dedi",
    "Rüyamda yemiştim",
    "Gömleğim yeni"
  ];
  var REPLIK = {
    fatma: {
      merhaba: ["Hoş geldin kuzum, sofra hazır!", "Gel kuzum gel, yemek soğumasın."],
      servis: ["Bunu da ye, bunu da ye!", "Elimle yaptım, hepsi bitecek!", "Az koydum zaten.", "Bu sefer bi güzel oldu, bi güzel oldu…", "Dibini de sıyır, sünnettir.", "Komşular bayıldı buna!", "Bir deri bir kemik kalmışsın.", "Sana özel ayırdım bunu.", "Yerine yenisi geldi!", "Boş tabak uğursuzluktur."],
      yesene: ["Soğutma yavrum, ye hadi!", "Beğenmedin mi yoksa?", "Tabağa bakmakla doyulmaz.", "Bir lokmadan ne olur?", "Kaşığın mı yok?", "Açken sen, sen değilsin."],
      don: ["Dur, ocakta bir şey daha var.", "Arkamı döndüm, sen ye.", "Altını kısayım şunun.", "Bir tuzuna bakayım…"],
      yakala: ["Gördüm! Vallahi gördüm!", "Kediye mi veriyorsun sen onu?", "Benim gözüm arkamda!"],
      yakalaSaksi: ["O saksı niye büyüyor sanıyorsun?", "Çiçeğime ne döküyorsun sen?"],
      tamam: ["E iyi, buna laf diyemem.", "Peki bakalım, öyle olsun.", "Hadi bu seferlik…"],
      eski: ["Onu demin de dedin!", "Aynı masal, aynı masal…"],
      aferin: ["Maşallah, aslan torunum!", "Kurban olduğum, ne güzel yiyor!", "Yarasın yavrum, yarasın!"],
      kus: ["Ben sana küstüm."],
      doy: ["Uyudu kuzum. Kalkınca yer."]
    },
    hatce: {
      merhaba: ["Hoş geldun uşağum, otur bakayum!"],
      servis: ["Ye uşağum, bu daha başlangıç!", "Uy, tabağun boş kalmış!", "Haydi haydi, sallanma!", "Habu hamsi seni bekliyi.", "Tereyağı bol, korkma!", "Yayladan geldi bu, yayladan!", "Bunsuz kalkamazsun da!", "Rüzgâr alsa uçacaksun!"],
      yesene: ["Ne bakaysun, yesene!", "Soğudi, soğudi!", "Karadeniz çocuğu böyle mi yer?", "Kaşuk elunde, akıl nerde?"],
      don: ["Dur hele, tencereye bakayum.", "Döndüm arkamu, sen ye.", "Çayun altını kısayum."],
      yakala: ["Uyy! Ne yapaysun sen?", "Gördüm da, gördüm!", "Kedi benden çok yedi!"],
      yakalaSaksi: ["Çiçeğum yemek mi yer da?", "O saksı neden kokayi?"],
      tamam: ["Eyi, öyle olsun da.", "Haydi bu sefer yedum."],
      eski: ["Habunu demin dedun!", "Ben unutur muyum da?"],
      aferin: ["Aferin uşağuma!", "İşte bizum uşak!"],
      kus: ["Küstüm sana, konuşma benlan."],
      doy: ["Yattı uşak. Muhlama kaldı!"]
    },
    nazife: {
      merhaba: ["Hoş geldin gari, otur hele!"],
      servis: ["Bu ottur ot, dokunmaz!", "Zeytinyağlı bu, hafif gari.", "Bi lokmacık daha!", "Bahçeden topladım sabahleyin.", "Şevketibostan bu, herkes bilmez.", "Yağına ekmek ban, yağına!", "Zeytin bizim ağacın, ye.", "Sofrada kalan ağlarmış."],
      yesene: ["Yisene gari!", "Ne o, beğenmedin mi?", "Ot bu, ot! Dokunmaz diyom.", "Tabak sana bakıyo."],
      don: ["Şu otları bi karıştırem.", "Bakmıyom ben, ye sen.", "Limon nerdeydi…"],
      yakala: ["Hah! Yakaladım seni!", "Nere gidiyo o dolma?", "Ben dönmedim ki, öyle durdum."],
      yakalaSaksi: ["Sardunya yemek yemez gari!", "Ben onu suyla suluyom!"],
      tamam: ["Eyi madem, gücenmedim.", "Hadi neyse gari."],
      eski: ["Bunu az evvel dediydin!", "Bunadım mı sandın beni?"],
      aferin: ["Hah şöyle, maşallah!", "Gözüm gönlüm açıldı gari!"],
      kus: ["Gücendim gari, gücendim."],
      doy: ["Daldı gitti. Karpuz kesiverseydim."]
    },
    zekiye: {
      merhaba: ["Hoş geldin yavrım, sofraya buyur!"],
      servis: ["Bu ne ki? Daha kebap gelecek!", "Acısı azdır, gorkma, ye!", "Baklavasız sofradan kalkılmaz!", "Fıstığı bol, eli bol olanın.", "Bu daha çorbası bunun!", "Kemiğini sıyır hele, kemiğini!", "Tepsiyle geldi, tepsiyle gider.", "Bir de bunun içi var, içi!"],
      yesene: ["Hele ye, sovutma!", "Gözünü seveyim, bir lokma!", "Acı değil o, acı değil!", "Beni mahalleye rezil etme."],
      don: ["Ocaktaki yanmasın, bir bakayım.", "Hele ben dönem, sen ye.", "Közü gözüm tutmadı…"],
      yakala: ["Abooov! O nereye gidiyor?", "Ben bunu gördüm!", "Kediye ha, kediye!"],
      yakalaSaksi: ["Saksıya yemek ekilir mi?", "Çiçeğim şişti, çiçeğim!"],
      tamam: ["Eh, canın sağ olsun.", "Hadi, hatırın var."],
      eski: ["Bunu söyledin ya demin!", "Yeni laf bul hele."],
      aferin: ["Gurban olurum sana!", "Heç böyle yiyen görmedim!"],
      kus: ["Gırıldım ben sana."],
      doy: ["Uyudu garibim. Künefe kaldı!"]
    },
    nevin: {
      merhaba: ["Hoş geldin şekerim. Bana babaanne deme."],
      servis: ["Kinoalı bu, hiç saymaz.", "Tarifini dizide gördüm.", "Ay azıcık koydum, minicik.", "Şefin tabağı gibi oldu, bak.", "Bunu Paris'te yemiştim ben.", "Porselen o, dikkat et şekerim.", "Glutensiz. Yani biraz glutenli.", "Konken günüm için yapmıştım."],
      yesene: ["Yemezsen alınırım, bilesin.", "Soğuk yenmez o şekerim.", "Çatalı da mı ben tutayım?", "Yüzün düştü, ye biraz."],
      don: ["Bir saniye, fırın ötüyor.", "Ay telefon… sen devam et.", "Rujum nerede benim?"],
      yakala: ["Aa! Üstüme iyilik sağlık!", "O kedi secereli, onu yemez!"],
      yakalaSaksi: ["Orkidemi mi suluyorsun sen?", "O çiçek ithal şekerim, ithal!"],
      tamam: ["Peki hayatım, anlayışlıyım ben.", "Hadi bu seferlik inandım."],
      eski: ["Bunu az önce söyledin şekerim.", "Not alıyorum ben, not."],
      aferin: ["Ay bayıldım, aferin!", "İşte zevk sahibi torun!"],
      kus: ["Kırıldım. Çok kırıldım."],
      doy: ["Uyudu. Dur fotoğrafını çekeyim."]
    },
    dede: { soda: ["Al evladım, soda iç, açılırsın."], ittir: ["Şşş, bunu da sen ye.", "Babaannene söyleme."], geri: ["Tüh, yemedi numarayı."] },
    komsu: { gel: ["Komşu! Börek getirdim!", "Ben buradan görüyorum ha!"], git: ["Ay, ocakta sütüm var!"] }
  };
  var OGUN = [
    { ad: "Kahvaltı", saat: 9, gok: ["#bbdae5", "#f4edd8"], isik: "rgba(255,240,200,0)" },
    { ad: "Öğle yemeği", saat: 13, gok: ["#8fc0d8", "#e3f0f1"], isik: "rgba(255,255,255,0)" },
    { ad: "Beş çayı", saat: 17, gok: ["#e1c499", "#f0e3cb"], isik: "rgba(255,170,70,.10)" },
    { ad: "Akşam yemeği", saat: 20, gok: ["#60577f", "#d69983"], isik: "rgba(120,50,110,.16)" },
    { ad: "Gece atıştırması", saat: 23, gok: ["#1d223d", "#41496e"], isik: "rgba(20,24,80,.30)" }
  ];
  var CEYIZ = [
    { id: "lastik", ad: "Lastikli eşofman", acik: "Miden daha geç dolar", fiyat: [30, 70, 140, 260, 450] },
    { id: "kedi", ad: "Kedinin iştahı", acik: "Kedi daha çok yer, daha çabuk acıkır", fiyat: [30, 70, 140, 260, 450] },
    { id: "saksi", ad: "Geniş saksı", acik: "Saksı daha çok yemek alır", fiyat: [25, 60, 120, 220, 400] },
    { id: "yanak", ad: "Sıkılacak yanak", acik: "Babaanne daha zor küser", fiyat: [35, 80, 160, 300, 500] },
    { id: "soda", ad: "Dedenin soda kasası", acik: "Dede daha sık soda getirir", fiyat: [40, 90, 180, 320, 540] }
  ];
  var KEDILER = [
    { id: "tekir", ad: "Tekir", fiyat: 0 },
    { id: "pamuk", ad: "Pamuk", fiyat: 80 },
    { id: "duman", ad: "Duman", fiyat: 160 },
    { id: "zeytin", ad: "Zeytin", fiyat: 240 },
    { id: "kaymak", ad: "Kaymak", fiyat: 400 }
  ];
  var ORTULER = [
    { id: "kiraz", ad: "Kirazlı muşamba", fiyat: 0 },
    { id: "limon", ad: "Limonlu muşamba", fiyat: 60 },
    { id: "kare", ad: "Piknik karesi", fiyat: 100 },
    { id: "cini", ad: "Çini desenli", fiyat: 180 },
    { id: "gul", ad: "Güllü kadife", fiyat: 300 }
  ];
  var GOREV = [
    { id: "tabak1", y: (n) => `Tek sofrada ${n} tabak dayan`, tur: "enTabak", h: [12, 20, 30, 45], o: [15, 25, 40, 70] },
    { id: "toplam", y: (n) => `Toplam ${n} tabak bitir`, tur: "tabak", h: [30, 60, 120, 200], o: [15, 25, 45, 70] },
    { id: "kedi", y: (n) => `Kediye ${n} lokma ver`, tur: "kedi", h: [15, 30, 60, 120], o: [12, 20, 35, 60] },
    { id: "saksi", y: (n) => `Saksıya ${n} lokma dök`, tur: "saksi", h: [10, 25, 50, 100], o: [12, 20, 35, 60] },
    { id: "bahane", y: (n) => `${n} bahane yuttur`, tur: "bahane", h: [5, 12, 25, 50], o: [12, 20, 35, 60] },
    { id: "ye", y: (n) => `${n} lokma ye`, tur: "ye", h: [40, 90, 180, 350], o: [12, 20, 35, 60] },
    { id: "soda", y: (n) => `Dededen ${n} soda kap`, tur: "soda", h: [2, 5, 10, 20], o: [12, 20, 35, 60] },
    { id: "temiz", y: (n) => `Yakalanmadan ${n} tabak bitir`, tur: "temiz", h: [8, 14, 22, 32], o: [15, 30, 50, 80] },
    { id: "numara", y: (n) => `${n} numarayı yeme`, tur: "numara", h: [3, 8, 16, 30], o: [12, 25, 40, 70] }
  ];
  var HARCLIK = [10, 15, 20, 25, 30, 40, 75];
  function ozelGun(d = /* @__PURE__ */ new Date()) {
    const n = (d.getMonth() + 1) * 100 + d.getDate(), y = d.getFullYear();
    if (n >= 1215 || n <= 107) return "yilbasi";
    const bayram = { 2027: [[308, 312], [515, 520]], 2028: [[225, 229], [503, 508]], 2029: [[213, 217], [422, 427]] }[y] || [];
    if (bayram.some(([a, b]) => n >= a && n <= b)) return "bayram";
    return "";
  }

  // src/oyun.js
  var kis = (v, a, b) => v < a ? a : v > b ? b : v;
  var AYAR = {
    hazim: 1,
    yuk: 1.25,
    yukArtis: 7e-3,
    bakSure: 3.2,
    donSure: 3,
    enAzBak: 1.2,
    enAzDon: 0.95,
    hizlanma: 0.019,
    sizinti: 0.25,
    ciftServis: 0.012,
    yakala: 18,
    bosta: 3.4,
    bostaSabir: 1.7,
    eskiBahane: 15,
    bahaneBedel: 5,
    bahaneSogu: 10,
    kediKap: 6,
    saksiKap: 5,
    kediBosalma: 0.36,
    saksiBosalma: 0.22,
    sodaGuc: 24,
    kuyruk: 3
  };
  function yeniOyun({ tip = "fatma", guc = {}, olay = () => {
  }, rnd = Math.random, ders = false, ozel: ozel2 = "" } = {}) {
    const B = BABAANNE.find((b) => b.id === tip), g = (k) => guc[k] || 0;
    const s2 = {
      tip,
      B,
      ozel: ozel2,
      ders: ders ? 0 : -1,
      t: 0,
      bitti: "",
      dur: false,
      mide: 0,
      gonul: 80,
      tabak: 0,
      altin: 0,
      seri: 0,
      enSeri: 0,
      kedi: 0,
      saksi: 0,
      kediKap: AYAR.kediKap + g("kedi") * 2,
      saksiKap: AYAR.saksiKap + g("saksi") * 2,
      yemek: null,
      sira: [],
      faz: "servis",
      fazT: 0,
      fazSure: 1,
      sogu: 0,
      sonLokma: 0,
      sonAksiyon: 0,
      bosta: 0,
      bahane: null,
      hafiza: [],
      olay: null,
      olayT: 0,
      olaySay: 0,
      sonrakiOlay: 6,
      sonOlay: "",
      ogun: 0,
      gun: 1,
      devam: 0,
      temiz: 0,
      supheli: 0,
      karanlik: 0,
      sonYemek: [],
      say: { ye: 0, kedi: 0, saksi: 0, bahane: 0, soda: 0, numara: 0, yakalanma: 0 }
    };
    const hiz = () => B.hiz * (1 + Math.min(s2.tabak, 160) * AYAR.hizlanma);
    const sure = (k, az) => Math.max(az, k / hiz()) * (0.82 + rnd() * 0.36);
    const yuk = (Y) => Y.a * B.agirlik * AYAR.yuk * (1 + s2.tabak * AYAR.yukArtis) * (1 - g("lastik") * 0.055);
    const gonulDus = (v) => {
      s2.gonul = kis(s2.gonul - v * (1 - g("yanak") * 0.075), 0, 100);
    };
    function yeniYemek(ozelTabak) {
      let m = B.menu, id, d = 0;
      if (s2.ozel === "yilbasi" && rnd() < 0.12) id = "kestane";
      else if (s2.ozel === "bayram" && rnd() < 0.22) id = "lokum";
      else do {
        id = m[rnd() * m.length | 0];
        d++;
      } while (s2.sonYemek.includes(id) && d < 12);
      s2.sonYemek.push(id);
      if (s2.sonYemek.length > 3) s2.sonYemek.shift();
      if (s2.ders >= 0) id = s2.tabak ? "kofte" : "kofte";
      return { id, kalan: YEMEK[id].n, yenen: 0, altin: !!ozelTabak };
    }
    function koy(y) {
      if (!s2.yemek) {
        s2.yemek = y;
        s2.bosta = 0;
        olay("tabak", y);
        return;
      }
      if (s2.sira.length >= AYAR.kuyruk) {
        gonulDus(13);
        olay("tasti");
        return;
      }
      s2.sira.push(y);
      gonulDus(3.5);
      olay("birikti", y);
    }
    function fazGec(f2, sr) {
      s2.faz = f2;
      s2.fazT = 0;
      s2.fazSure = sr;
      olay("faz", f2);
    }
    function tabakBitti(nasil) {
      const y = s2.yemek;
      s2.yemek = null;
      s2.tabak++;
      s2.seri++;
      s2.temiz++;
      s2.enSeri = Math.max(s2.enSeri, s2.seri);
      s2.enTemiz = Math.max(s2.enTemiz || 0, s2.temiz);
      let a = 0.55 * B.altin * (1 + Math.min(s2.seri, 20) * 0.03);
      if (y.altin && y.yenen >= YEMEK[y.id].n) {
        a += 6;
        olay("altinTabak");
      }
      s2.altin += a;
      if (nasil === "ye") s2.gonul = kis(s2.gonul + 2.2, 0, 100);
      olay("bitti", { nasil, y });
      const no = s2.tabak / 10 | 0;
      if (s2.tabak % 10 === 0) {
        s2.ogun = no % OGUN.length;
        s2.gun = 1 + (no / OGUN.length | 0);
        s2.gonul = kis(s2.gonul + 10, 0, 100);
        s2.mide = Math.max(0, s2.mide - 12);
        olay("ogun", { ogun: s2.ogun, gun: s2.gun });
      }
      if (s2.sira.length) {
        s2.yemek = s2.sira.shift();
        s2.bosta = 0;
        olay("tabak", s2.yemek);
      } else if (s2.faz === "bak" && s2.ders < 0) {
        s2.bakKalan = Math.max(0.3, s2.bakHedef - s2.bakGecen);
        fazGec("servis", Math.max(0.38, 0.6 / hiz()));
      } else if (s2.ders >= 0) koy(yeniYemek());
      else if (s2.faz === "don") s2.fazSure = Math.min(s2.fazSure, s2.fazT + 0.9);
    }
    const goruyor = () => {
      if (s2.karanlik > 0) return false;
      if (s2.olay === "komsu" && s2.olayT > 0.7) return true;
      if (s2.faz === "don" || s2.faz === "uyari" || s2.faz === "telefon") return false;
      if (s2.faz === "donus") return s2.fazT > s2.fazSure * 0.5;
      if (s2.faz === "gidis") return s2.fazT < s2.fazSure * 0.55;
      return true;
    };
    function yakalandi(kim) {
      if (s2.ders >= 0) {
        s2.sonAksiyon = s2.t + 0.4;
        olay("dersYanlis");
        return;
      }
      s2.bakKalan = 0;
      s2.say.yakalanma++;
      s2.seri = 0;
      s2.temiz = 0;
      gonulDus(AYAR.yakala);
      s2.bahane = null;
      const y = yeniYemek();
      if (s2.sira.length < AYAR.kuyruk) s2.sira.push(y);
      fazGec("yakala", 1.55);
      olay("yakalandi", { kim, komsu: s2.olay === "komsu" });
    }
    function toparla() {
      s2.olay = null;
      s2.karanlik = 0;
      s2.bahane = null;
      s2.bakKalan = 0;
    }
    function kontrol() {
      if (s2.bitti) return;
      if (s2.mide >= 100) {
        s2.mide = 100;
        s2.bitti = "doydu";
        toparla();
        fazGec("doy", 99);
        olay("son", "doydu");
      } else if (s2.gonul <= 0) {
        s2.gonul = 0;
        s2.bitti = "kustu";
        toparla();
        fazGec("kus", 99);
        olay("son", "kustu");
      }
    }
    const hazir2 = () => !s2.bitti && !s2.dur && !s2.bahane && s2.yemek && s2.faz !== "yakala" && s2.t - s2.sonAksiyon > 0.1;
    const A = {
      ye() {
        if (!hazir2()) return false;
        s2.sonAksiyon = s2.t;
        const y = s2.yemek, Y = YEMEK[y.id];
        y.kalan--;
        y.yenen++;
        s2.bosta = 0;
        s2.mide += yuk(Y);
        if (s2.ders >= 0) s2.mide = Math.min(s2.mide, 45);
        s2.say.ye++;
        s2.gonul = kis(s2.gonul + (goruyor() ? 1.5 : 0.3), 0, 100);
        olay("ye", { y, Y, i: y.kalan });
        if (y.kalan <= 0) tabakBitti("ye");
        dersIle("ye");
        kontrol();
        return true;
      },
      kedi() {
        if (!hazir2()) return false;
        s2.sonAksiyon = s2.t;
        const y = s2.yemek, Y = YEMEK[y.id];
        if (goruyor()) {
          yakalandi("kedi");
          kontrol();
          return true;
        }
        if (!Y.kedi) {
          olay("kediIstemez", { y });
          s2.sonAksiyon = s2.t + 0.25;
          return true;
        }
        if (s2.kedi >= s2.kediKap) {
          olay("kediTok");
          s2.sonAksiyon = s2.t + 0.3;
          if (s2.faz === "don" || s2.faz === "telefon") fazGec("uyari", 0.28);
          return true;
        }
        const n = Math.min(2, y.kalan);
        y.kalan -= n;
        s2.kedi = Math.min(s2.kediKap, s2.kedi + n);
        s2.say.kedi += n;
        s2.bosta = 0;
        olay("kedi", { y, Y, n, i: y.kalan });
        if (y.kalan <= 0) tabakBitti("kedi");
        dersIle("kedi");
        return true;
      },
      saksi() {
        if (!hazir2()) return false;
        s2.sonAksiyon = s2.t;
        const y = s2.yemek, Y = YEMEK[y.id];
        if (goruyor()) {
          yakalandi("saksi");
          kontrol();
          return true;
        }
        if (s2.saksi >= s2.saksiKap) {
          olay("saksiTok");
          s2.sonAksiyon = s2.t + 0.25;
          return true;
        }
        y.kalan--;
        s2.saksi = Math.min(s2.saksiKap, s2.saksi + 1);
        s2.say.saksi++;
        s2.bosta = 0;
        olay("saksi", { y, Y, n: 1, i: y.kalan });
        if (y.kalan <= 0) tabakBitti("saksi");
        dersIle("saksi");
        return true;
      },
      bahaneAc() {
        if (!hazir2() || s2.sogu > 0) return false;
        if (s2.faz !== "bak" && s2.faz !== "numara") {
          olay("bahaneYok");
          return false;
        }
        const eski = s2.hafiza.slice(), yeni = BAHANE.map((_, i) => i).filter((i) => !eski.includes(i));
        const kac = Math.min(2, eski.length / 2.2 | 0), sec = [];
        const cek = (a) => {
          const i = a.splice(rnd() * a.length | 0, 1)[0];
          sec.push(i);
        };
        for (let i = 0; i < kac && eski.length; i++) cek(eski);
        while (sec.length < 3 && yeni.length) cek(yeni);
        sec.sort(() => rnd() - 0.5);
        s2.bahane = { sec, t: 0, sure: Math.max(2.6, 5 - s2.tabak * 0.02) };
        olay("bahaneAc", s2.bahane);
        return true;
      },
      bahaneSec(i) {
        if (!s2.bahane) return false;
        const id = s2.bahane.sec[i];
        s2.bahane = null;
        if (i < 0 || id === void 0) {
          gonulDus(5);
          s2.sogu = 4;
          olay("bahaneSustu");
          kontrol();
          return true;
        }
        if (s2.hafiza.includes(id)) {
          gonulDus(AYAR.eskiBahane);
          s2.sogu = 5;
          s2.seri = 0;
          olay("bahaneEski", BAHANE[id]);
          kontrol();
          return true;
        }
        s2.hafiza.push(id);
        if (s2.hafiza.length > B.hafiza) s2.hafiza.shift();
        gonulDus(AYAR.bahaneBedel);
        s2.sogu = AYAR.bahaneSogu;
        s2.say.bahane++;
        s2.bosta = 0;
        olay("bahaneOldu", BAHANE[id]);
        if (s2.yemek) {
          s2.yemek.kalan = 0;
          tabakBitti("bahane");
        }
        dersIle("bahane");
        kontrol();
        return true;
      },
      dede() {
        if (s2.bitti || s2.dur) return false;
        if (s2.olay === "soda") {
          s2.mide = Math.max(0, s2.mide - AYAR.sodaGuc);
          s2.say.soda++;
          olay("sodaIcti");
          olayBitir();
          return true;
        }
        if (s2.olay === "ittir") {
          olay("dedeGeri");
          s2.altin += 1;
          olayBitir();
          return true;
        }
        return false;
      },
      devam() {
        const neden = s2.bitti;
        s2.bitti = "";
        s2.devam++;
        if (neden === "doydu") s2.mide = 34;
        else s2.gonul = 60;
        s2.gonul = Math.max(s2.gonul, 40);
        s2.mide = Math.min(s2.mide, 60);
        s2.sira = s2.sira.slice(0, 1);
        if (!s2.yemek) koy(yeniYemek());
        toparla();
        s2.sogu = 0;
        s2.bosta = 0;
        s2.sonAksiyon = 0;
        s2.bakHedef = 2.6;
        s2.bakGecen = 0;
        fazGec("bak", 2.6);
        olay("devam");
      },
      bitir() {
        if (!s2.bitti) {
          s2.bitti = "kalkti";
          toparla();
          olay("son", "kalkti");
        }
      }
    };
    function olayBaslat(ad) {
      s2.olay = ad;
      s2.sonOlay = ad;
      s2.olayT = 0;
      s2.olaySay++;
      s2.olaySure = { telefon: 5.6, komsu: 8.5, soda: 3.8, ittir: 3, elektrik: 6 }[ad];
      if (ad === "telefon") fazGec("telefon", 5.6);
      if (ad === "elektrik") s2.karanlik = 6;
      olay("olay", ad);
    }
    function olayBitir() {
      const a = s2.olay;
      s2.olay = null;
      s2.sonrakiOlay = s2.tabak + 5 + (rnd() * 4 | 0);
      s2.olayArasi = 3;
      olay("olayBitti", a);
    }
    function olaySec() {
      const h = [["telefon", s2.tip === "nevin" ? 4 : 2], ["soda", (s2.mide > 45 ? 4 : 1) + g("soda") * 0.9], ["ittir", 1.6]];
      if (s2.tabak >= 8) h.push(["komsu", 1.9]);
      if (s2.tabak >= 12) h.push(["elektrik", 1.8]);
      const L = h.filter((x) => x[0] !== s2.sonOlay);
      let r = rnd() * L.reduce((a, b) => a + b[1], 0);
      for (const [a, w] of L) if ((r -= w) <= 0) return a;
      return "soda";
    }
    function dersGec(n) {
      s2.ders = n;
      s2.dersT = s2.dersYe = 0;
      olay("ders", n);
    }
    function dersAtla() {
      if (s2.ders === 1) dersGec(2);
      else if (s2.ders === 2) {
        dersGec(3);
        fazGec("uyari", 0.8);
      } else if (s2.ders === 4) dersGec(5);
      else if (s2.ders === 5) A.dersBitir();
    }
    function dersSure(dt) {
      s2.dersT = (s2.dersT || 0) + dt;
      if (!s2.bahane && s2.dersT > { 1: 8, 2: 8, 4: 9, 5: 7 }[s2.ders]) dersAtla();
    }
    function dersIle(ne) {
      if (s2.ders < 0) return;
      const gec = dersGec;
      if (ne === "ye") s2.dersYe = (s2.dersYe || 0) + 1;
      if (s2.ders === 5) return A.dersBitir();
      if (ne === "ye" && s2.dersYe >= 3 && [1, 2, 4].includes(s2.ders)) return dersAtla();
      if (s2.ders === 0 && ne === "ye" && s2.say.ye >= 2) {
        gec(1);
        fazGec("gidis", 0.5);
      } else if (s2.ders === 1 && ne === "kedi") {
        gec(2);
        if (!s2.yemek) koy(yeniYemek());
      } else if (s2.ders === 2 && ne === "saksi") {
        gec(3);
        fazGec("uyari", 0.8);
      } else if (s2.ders === 4 && ne === "bahane") {
        gec(5);
      }
    }
    A.dersBitir = () => {
      s2.ders = -1;
      s2.mide = 10;
      s2.gonul = 85;
      s2.kedi = s2.saksi = 0;
      if (!s2.yemek) koy(yeniYemek());
      s2.bakHedef = 2.2;
      s2.bakGecen = 0;
      fazGec("bak", 2.2);
      olay("ders", -1);
    };
    function adim(dt0) {
      if (s2.dur || s2.bitti) {
        s2.fazT += dt0;
        return;
      }
      let dt = dt0;
      if (s2.bahane) {
        s2.bahane.t += dt0;
        dt = dt0 * 0.1;
        if (s2.bahane.t > s2.bahane.sure && s2.ders < 0) A.bahaneSec(-1);
      }
      s2.t += dt;
      s2.fazT += dt;
      s2.sogu = Math.max(0, s2.sogu - dt);
      const D3 = s2.ders >= 0;
      if (!D3) {
        s2.mide = Math.max(0, s2.mide - AYAR.hazim * dt);
        gonulDus((AYAR.sizinti + s2.tabak * 6e-3) * dt);
      }
      s2.kedi = Math.max(0, s2.kedi - (AYAR.kediBosalma + g("kedi") * 0.05) * dt);
      s2.saksi = Math.max(0, s2.saksi - AYAR.saksiBosalma * dt);
      if (s2.karanlik > 0) {
        s2.karanlik -= dt;
        if (s2.karanlik <= 0) {
          s2.karanlik = 0;
          olay("isikGeldi");
        }
      }
      if (s2.faz === "bak" || s2.faz === "servis") s2.bakGecen = (s2.bakGecen || 0) + dt;
      if (D3) dersSure(dt);
      if (s2.faz === "bak" && s2.yemek && !D3 && !s2.karanlik) {
        s2.bosta += dt;
        if (s2.bosta > AYAR.bostaSabir) {
          gonulDus((AYAR.bosta + s2.tabak * 0.03) * dt);
          if (!s2.durttu) {
            s2.durttu = 1;
            olay("yesene");
          }
        }
      }
      if (s2.bosta < 0.1) s2.durttu = 0;
      s2.olayArasi = Math.max(0, (s2.olayArasi || 0) - dt);
      if (!D3) {
        if (!s2.olay && s2.tabak >= s2.sonrakiOlay && !s2.olayArasi && s2.faz === "bak" && s2.fazT > 0.4) olayBaslat(olaySec());
        if (s2.olay) {
          s2.olayT += dt;
          if (s2.olayT > s2.olaySure) {
            if (s2.olay === "ittir") {
              koy({ id: "kofte", kalan: 4, yenen: 0 });
              olay("dedeKoydu");
            }
            olayBitir();
          }
        }
      }
      if (s2.fazT >= s2.fazSure) fazSonu(D3);
      kontrol();
    }
    function bakSonu() {
      const num = s2.tabak >= 5 && s2.olay !== "komsu" && !s2.karanlik && s2.sonNum !== s2.tabak && rnd() < B.kurnaz + Math.min(0.12, s2.tabak * 2e-3);
      if (num) {
        s2.sonNum = s2.tabak;
        fazGec("numara", 1.5 + rnd() * 0.8);
      } else fazGec("gidis", 0.42);
    }
    function fazSonu(D3) {
      switch (s2.faz) {
        case "servis":
          koy(yeniYemek(!D3 && s2.tabak > 4 && rnd() < 0.07));
          if (!D3 && !s2.bakKalan && s2.tabak > 11 && rnd() < Math.min(0.7, (s2.tabak - 10) * AYAR.ciftServis)) koy(yeniYemek());
          if (!s2.bakKalan) {
            s2.bakHedef = sure(AYAR.bakSure, AYAR.enAzBak);
            s2.bakGecen = 0;
          }
          if (!D3 && s2.bakKalan && s2.bakGecen >= s2.bakHedef) bakSonu();
          else fazGec("bak", D3 ? 9999 : s2.bakKalan || s2.bakHedef);
          s2.bakKalan = 0;
          if (D3 && s2.ders === 3) {
            dersGec(4);
          }
          break;
        case "bak":
          bakSonu();
          break;
        case "numara":
          s2.say.numara++;
          s2.altin += 0.6;
          olay("numaraBitti");
          fazGec("gidis", 0.4);
          break;
        case "gidis":
          fazGec("don", D3 ? 9999 : sure(AYAR.donSure, AYAR.enAzDon));
          break;
        case "don":
        case "telefon":
          fazGec("uyari", Math.max(0.26, 0.42 / Math.sqrt(hiz())));
          break;
        case "uyari":
          fazGec("donus", 0.34);
          break;
        case "donus":
          fazGec("servis", D3 ? 0.8 : Math.max(0.45, 0.72 / hiz()));
          break;
        case "yakala":
          s2.bakHedef = sure(AYAR.bakSure * 0.7, AYAR.enAzBak);
          s2.bakGecen = 0;
          fazGec("bak", s2.bakHedef);
          if (!s2.yemek && s2.sira.length) {
            s2.yemek = s2.sira.shift();
            olay("tabak", s2.yemek);
          }
          break;
      }
    }
    s2.goruyor = goruyor;
    return { s: s2, ...A, adim, goruyor };
  }

  // src/cizim.js
  var INK = "#4f3d3a";
  var TAU = Math.PI * 2;
  var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  var lerp = (a, b, t) => a + (b - a) * t;
  var ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  var geri = (t) => {
    t = clamp(t, 0, 1);
    const s2 = 1.9;
    t -= 1;
    return t * t * ((s2 + 1) * t + s2) + 1;
  };
  function yeniTuval(w, h, k = 1) {
    const cv = document.createElement("canvas");
    cv.width = Math.ceil(w * k);
    cv.height = Math.ceil(h * k);
    const c = cv.getContext("2d");
    c.scale(k, k);
    c.lineJoin = c.lineCap = "round";
    return [cv, c];
  }
  function egri(c, p, kapali = true, g = 0.5, basla2 = true) {
    const n = p.length, at = (i) => kapali ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
    if (basla2) c.beginPath();
    c.moveTo(p[0][0], p[0][1]);
    const son2 = kapali ? n : n - 1;
    for (let i = 0; i < son2; i++) {
      const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2), k = g / 3;
      c.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, d[0], d[1]);
    }
    if (kapali) c.closePath();
  }
  function elips(c, x, y, rx, ry = rx, r = 0, basla2 = true) {
    if (basla2) c.beginPath();
    c.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r));
    c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), r, 0, TAU);
  }
  function kutu(c, x, y, w, h, r = 6) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  }
  function boya(c, dolgu, kalin = 2.6, ink = INK) {
    if (dolgu) {
      c.fillStyle = dolgu;
      c.fill();
    }
    if (kalin) {
      c.strokeStyle = ink;
      c.lineWidth = kalin;
      c.stroke();
    }
  }
  function cizgi(c, p, renk = INK, kalin = 2.4, kapali = false) {
    if (p.length === 2) {
      c.beginPath();
      c.moveTo(...p[0]);
      c.lineTo(...p[1]);
    } else egri(c, p, kapali);
    c.strokeStyle = renk;
    c.lineWidth = kalin;
    c.stroke();
  }
  function icinde(c, f2) {
    c.save();
    c.clip();
    f2();
    c.restore();
  }
  function grad(c, y0, y1, ...r) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    r.forEach((k, i) => g.addColorStop(i / (r.length - 1), k));
    return g;
  }
  function rgrad(c, x, y, r0, r1, ...r) {
    const g = c.createRadialGradient(x, y, r0, x, y, r1);
    r.forEach((k, i) => g.addColorStop(i / (r.length - 1), k));
    return g;
  }
  var desenler = /* @__PURE__ */ new Map();
  var YUMUSAK = { "f-elb": ["#8c4a5a", 0.5], "h-elb": ["#456159", 0.45], "n-elb": ["#c3d0da", 0.5], "z-elb": ["#a8706a", 0.5], "v-elb": ["#e6c0ca", 0.5], "h-bas": ["#a8685a", 0.42], "h-onl": ["#a8685a", 0.45], "f-yel": ["#c9a566", 0.4], "n-yel": ["#94a072", 0.4], "z-yel": ["#7d4a5a", 0.4], "komsu": ["#5f918d", 0.4], "dede-hirka": ["#66725a", 0.4] };
  function desen(c, ad, w, h, f2) {
    let cv = desenler.get(ad);
    if (!cv) {
      cv = yeniTuval(w, h, 3)[0];
      const x = cv.getContext("2d");
      f2(x, w, h);
      if (YUMUSAK[ad]) {
        x.globalAlpha = YUMUSAK[ad][1];
        x.fillStyle = YUMUSAK[ad][0];
        x.fillRect(0, 0, w, h);
      }
      desenler.set(ad, cv);
    }
    const p = c.createPattern(cv, "repeat");
    p.setTransform(new DOMMatrix().scale(1 / 3));
    return p;
  }
  function cicek(c, x, y, r, renk, orta = "#f7c948", n = 5, d = 0) {
    c.fillStyle = renk;
    for (let i = 0; i < n; i++) {
      const a = d + i / n * TAU;
      c.beginPath();
      c.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.52, r * 0.4, a, 0, TAU);
      c.fill();
    }
    c.fillStyle = orta;
    c.beginPath();
    c.arc(x, y, r * 0.32, 0, TAU);
    c.fill();
  }
  function yaprak(c, x, y, r, a, renk) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = renk;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(r * 0.5, -r * 0.5, r, 0);
    c.quadraticCurveTo(r * 0.5, r * 0.5, 0, 0);
    c.fill();
    c.restore();
  }
  var rast = (s2) => () => (s2 = (s2 * 16807 + 11) % 2147483647) / 2147483647;

  // src/babaanne.js
  var D = Math.PI / 180;
  var sinir = (x, y, p = 2) => {
    const m = Math.max(4, 71 * Math.sqrt(Math.max(0, 1 - ((y + 4) / 77) ** 2)) - p);
    return clamp(x, -m, m);
  };
  var GIYSI = {
    fatma: {
      ten: ["#e7cdb5", "#d0aa90", "#be9785"],
      yanak: "#d59889",
      kas: "#ccc6c0",
      sac: "#eceae6",
      goz: "#503b2a",
      yuz: { en: 63, alt: 60, ust: -45, cene: 1 },
      burun: 11.5,
      gozluk: "yuvarlak",
      gozlukRenk: "#af8c4e",
      ortu: "cenealti",
      kol: 40,
      govde: 1.04,
      basRenk: "#faf7f1",
      bas: (c) => desen(c, "f-bas", 40, 40, (x, w, h) => {
        x.fillStyle = "#faf7f1";
        x.fillRect(0, 0, w, h);
        cicek(x, 11, 11, 7, "#c06571");
        cicek(x, 31, 31, 6, "#607fab");
        yaprak(x, 17, 14, 8, 0.4, "#638356");
        yaprak(x, 25, 30, 8, 3.5, "#638356");
        x.fillStyle = "#c9a064";
        for (const [a, b] of [[31, 9], [9, 31]]) {
          x.beginPath();
          x.arc(a, b, 1.6, 0, TAU);
          x.fill();
        }
      }),
      oya: ["#c06571", "#638356"],
      elbise: (c) => desen(c, "f-elb", 26, 26, (x, w, h) => {
        x.fillStyle = "#8a4054";
        x.fillRect(0, 0, w, h);
        cicek(x, 7, 7, 4, "#e6c1b6", "#d6b969");
        cicek(x, 20, 20, 4, "#ece1ce", "#c06571");
      }),
      yelek: (c) => orgu(c, "f-yel", "#c7a564", "#b88b43"),
      yelekKenar: "#9e7333",
      onluk: "#f8f5ed",
      nakis: ["#c06571", "#496e51"],
      eldiven: 0
    },
    hatce: {
      ten: ["#e9d0bc", "#d4af98", "#be9686"],
      yanak: "#cf8378",
      kas: "#685c56",
      sac: "#d5cfc9",
      goz: "#38544f",
      yuz: { en: 56, alt: 63, ust: -42, cene: 0.86 },
      burun: 15,
      gozluk: "",
      ortu: "kesan",
      kol: 36,
      govde: 0.92,
      basRenk: "#eae1d0",
      bas: (c) => desen(c, "h-bas", 44, 26, (x, w, h) => {
        x.fillStyle = "#ab514c";
        x.fillRect(0, 0, w, h);
        const s2 = [["#e8ddc7", 0, 4], ["#261a18", 5, 3], ["#cb9d65", 12, 3], ["#261a18", 20, 2], ["#e8ddc7", 23, 1.5]];
        for (const [r, y, k] of s2) {
          x.fillStyle = r;
          x.fillRect(0, y, w, k);
        }
        x.fillStyle = "rgba(43,23,19,.28)";
        x.fillRect(4, 0, 3, h);
        x.fillRect(26, 0, 3, h);
      }),
      oya: ["#e8ddc7", "#cb9d65"],
      elbise: (c) => desen(c, "h-elb", 22, 22, (x, w, h) => {
        x.fillStyle = "#2c4744";
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#99baa6";
        for (const [a, b] of [[5, 5], [16, 16]]) {
          x.beginPath();
          x.arc(a, b, 2, 0, TAU);
          x.fill();
        }
      }),
      yelek: (c) => orgu(c, "h-yel", "#3b343d", "#29242d"),
      yelekKenar: "#cb9d65",
      onluk: (c) => desen(c, "h-onl", 30, 30, (x, w, h) => {
        x.fillStyle = "#b45c52";
        x.fillRect(0, 0, w, h);
        [["#261a18", 0, 4], ["#e8ddc7", 6, 2], ["#cb9d65", 13, 5], ["#261a18", 22, 2]].forEach(([r, a, k]) => {
          x.fillStyle = r;
          x.fillRect(a, 0, k, h);
        });
      }),
      nakis: null
    },
    nazife: {
      ten: ["#d6b497", "#c29e84", "#a47860"],
      yanak: "#c99084",
      kas: "#e5e1db",
      sac: "#efece8",
      goz: "#4e6980",
      yuz: { en: 60, alt: 57, ust: -44, cene: 0.95 },
      burun: 11,
      gozluk: "yarim",
      gozlukRenk: "#73557b",
      ortu: "hasir",
      kol: 37,
      govde: 0.96,
      basRenk: "#ffffff",
      bas: (c) => desen(c, "n-bas", 30, 30, (x, w, h) => {
        x.fillStyle = "#ffffff";
        x.fillRect(0, 0, w, h);
        cicek(x, 8, 8, 5, "#6186ad", "#e3ca86");
        cicek(x, 23, 22, 5, "#83a6c4", "#e3ca86");
      }),
      oya: ["#6186ad", "#829855"],
      elbise: (c) => desen(c, "n-elb", 14, 14, (x, w, h) => {
        x.fillStyle = "#f8f9fa";
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#4e7aa2";
        x.fillRect(0, 0, w, 5.5);
      }),
      yelek: (c) => orgu(c, "n-yel", "#8e9d58", "#718040"),
      yelekKenar: "#5c6c31",
      onluk: "#f8f3e3",
      nakis: ["#829855", "#343c2e"]
    },
    zekiye: {
      ten: ["#cfa98f", "#ba927c", "#996952"],
      yanak: "#be8075",
      kas: "#362c2a",
      sac: "#8c8683",
      goz: "#2e221f",
      yuz: { en: 66, alt: 62, ust: -41, cene: 1.1 },
      burun: 13.5,
      gozluk: "",
      ortu: "altinli",
      kol: 45,
      govde: 1.16,
      basRenk: "#654175",
      bas: (c) => desen(c, "z-bas", 34, 34, (x, w, h) => {
        x.fillStyle = "#654175";
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#d3b570";
        for (const [a, b] of [[8, 8], [25, 25]]) {
          x.beginPath();
          for (let i = 0; i < 8; i++) {
            const r = i % 2 ? 1.6 : 4.6, t = i / 8 * TAU;
            x.lineTo(a + Math.cos(t) * r, b + Math.sin(t) * r);
          }
          x.fill();
        }
        x.fillStyle = "#be94c8";
        for (const [a, b] of [[25, 8], [8, 25]]) {
          x.beginPath();
          x.arc(a, b, 1.7, 0, TAU);
          x.fill();
        }
      }),
      oya: ["#d3b570", "#be94c8"],
      elbise: (c) => desen(c, "z-elb", 24, 24, (x, w, h) => {
        x.fillStyle = "#bf9f5e";
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#a14856";
        x.fillRect(0, 0, 8, h);
        x.fillStyle = "#e3d2a0";
        x.fillRect(10, 0, 2, h);
        x.fillStyle = "#654175";
        x.fillRect(16, 0, 4, h);
      }),
      yelek: (c) => orgu(c, "z-yel", "#7b394d", "#4f2130"),
      yelekKenar: "#d3b570",
      onluk: "#f6efe1",
      nakis: ["#a14856", "#bf9f5e"],
      bilezik: 1
    },
    nevin: {
      ten: ["#f0daca", "#dab8a4", "#bd9280"],
      yanak: "#dd9da5",
      kas: "#a4835a",
      sac: "#dbc79a",
      goz: "#486e6d",
      yuz: { en: 58, alt: 62, ust: -47, cene: 0.88 },
      burun: 9.5,
      gozluk: "kedi",
      gozlukRenk: "#b54c64",
      ortu: "fon",
      kol: 34,
      govde: 0.9,
      basRenk: "#dbc79a",
      ruj: "#bb5067",
      bas: () => "#dbc79a",
      oya: null,
      elbise: (c) => desen(c, "v-elb", 12, 12, (x, w, h) => {
        x.fillStyle = "#e5b7c2";
        x.fillRect(0, 0, w, h);
        x.strokeStyle = "#c78a99";
        x.lineWidth = 1.6;
        x.strokeRect(0, 0, w, h);
        x.strokeStyle = "#fff";
        x.lineWidth = 0.9;
        x.beginPath();
        x.moveTo(0, 6);
        x.lineTo(12, 6);
        x.moveTo(6, 0);
        x.lineTo(6, 12);
        x.stroke();
      }),
      yelek: null,
      yelekKenar: "#2a252d",
      onluk: null,
      inci: 1,
      ustluk: "#fdf9f4"
    }
  };
  function orgu(c, ad, a, b) {
    return desen(c, ad, 12, 10, (x, w, h) => {
      x.fillStyle = a;
      x.fillRect(0, 0, w, h);
      x.strokeStyle = b;
      x.lineWidth = 1.7;
      x.lineCap = "round";
      for (const o of [0, 6]) {
        x.beginPath();
        x.moveTo(o + 0.7, 1);
        x.lineTo(o + 3, 5);
        x.lineTo(o + 5.3, 1);
        x.moveTo(o + 0.7, 6);
        x.lineTo(o + 3, 10);
        x.lineTo(o + 5.3, 6);
        x.stroke();
      }
    });
  }
  var IFADE = {
    sevecen: { kas: [0, 7], kapak: 0.2, alt: 0.36, agiz: "gulus", al: 0.8 },
    konusan: { kas: [-2, 6], kapak: 0.13, alt: 0.2, agiz: "konus", al: 0.8 },
    bekleyen: { kas: [3, -7], kapak: 0.28, alt: 0.12, agiz: "duz", al: 0.6 },
    kurnaz: { kas: [2, -10], kapak: 0.34, alt: 0.3, agiz: "sirit", al: 0.8, tekKas: 1 },
    saskin: { kas: [-9, 4], kapak: 0, alt: 0, agiz: "o", al: 0.7, bebek: 0.72 },
    kizgin: { kas: [6, -20], kapak: 0.26, alt: 0.16, agiz: "kizgin", al: 1.2 },
    uzgun: { kas: [-3, 20], kapak: 0.3, alt: 0.05, agiz: "uzgun", al: 0.7, yas: 1 },
    mutlu: { kas: [-4, 8], kapak: 0, alt: 1, agiz: "kahkaha", al: 1.1 },
    supheli: { kas: [4, -12], kapak: 0.42, alt: 0.34, agiz: "buzuk", al: 0.6, tekKas: 1 }
  };
  function uzuv(c, S, H, l1, l2, yon, kol, el2, kalin, ten) {
    let dx = H[0] - S[0], dy = H[1] - S[1], d = Math.hypot(dx, dy) || 1;
    const m = l1 + l2 - 0.5;
    if (d > m) {
      H = [S[0] + dx / d * m, S[1] + dy / d * m];
      dx = H[0] - S[0];
      dy = H[1] - S[1];
      d = m;
    }
    const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), t = Math.atan2(dy, dx) + a * yon;
    const E2 = [S[0] + Math.cos(t) * l1, S[1] + Math.sin(t) * l1];
    const v = [H[0] - E2[0], H[1] - E2[1]], vl = Math.hypot(...v) || 1, u2 = [v[0] / vl, v[1] / vl];
    const M = [E2[0] + v[0] * 0.56, E2[1] + v[1] * 0.56];
    c.lineCap = "round";
    c.lineJoin = "round";
    const yol = (p) => {
      c.beginPath();
      c.moveTo(...p[0]);
      for (let i = 1; i < p.length; i++) c.lineTo(...p[i]);
    };
    yol([M, H]);
    c.strokeStyle = INK;
    c.lineWidth = kalin * 0.62 + 5.2;
    c.stroke();
    c.strokeStyle = ten[0];
    c.lineWidth = kalin * 0.62;
    c.stroke();
    c.save();
    c.translate(-u2[1] * -kalin * 0.14, u2[0] * -kalin * 0.14);
    c.strokeStyle = ten[1];
    c.globalAlpha = 0.45;
    c.lineWidth = kalin * 0.22;
    yol([M, H]);
    c.stroke();
    c.restore();
    if (el2) el2(H, Math.atan2(u2[1], u2[0]));
    const kivrim = [[S[0], S[1]], [lerp(S[0], E2[0], 0.55), lerp(S[1], E2[1], 0.55)], E2, M];
    const p2 = () => {
      c.beginPath();
      c.moveTo(...S);
      c.lineTo(lerp(S[0], E2[0], 0.7), lerp(S[1], E2[1], 0.7));
      c.quadraticCurveTo(E2[0], E2[1], lerp(E2[0], M[0], 0.55), lerp(E2[1], M[1], 0.55));
      c.lineTo(...M);
    };
    p2();
    c.strokeStyle = INK;
    c.lineWidth = kalin + 5.2;
    c.stroke();
    c.strokeStyle = kol;
    c.lineWidth = kalin;
    c.stroke();
    c.save();
    c.globalAlpha = 0.1;
    c.translate(0, kalin * 0.3);
    c.strokeStyle = "#200";
    c.lineWidth = kalin * 0.34;
    p2();
    c.stroke();
    c.restore();
    c.save();
    c.translate(...M);
    c.rotate(Math.atan2(u2[1], u2[0]));
    elips(c, kalin * 0.1, 0, kalin * 0.17, kalin * 0.5);
    boya(c, "rgba(255,255,255,.35)", 2.4);
    c.restore();
    return { E: E2, H, u: u2, M };
  }
  function el(c, H, a, ten, tip, ayna = 1) {
    c.save();
    c.translate(...H);
    c.rotate(a);
    c.scale(1, ayna);
    const T = ten[0], g = ten[1];
    if (tip === "yumruk") {
      egri(c, [[-6, -11], [8, -13], [17, -7], [18, 4], [11, 12], [-5, 11]]);
      boya(c, T, 2.5);
      cizgi(c, [[9, -8], [15, -5]], g, 1.8);
      cizgi(c, [[9, -1], [17, 0]], g, 1.8);
      cizgi(c, [[8, 6], [14, 6]], g, 1.8);
      egri(c, [[-2, -10], [6, -15], [13, -11], [6, -6]]);
      boya(c, T, 2.2);
    } else if (tip === "isaret") {
      egri(c, [[-6, -10], [7, -12], [13, -6], [13, 6], [6, 12], [-5, 10]]);
      boya(c, T, 2.5);
      egri(c, [[8, -10], [27, -8], [31, -5], [27, -2], [9, -2]]);
      boya(c, T, 2.4);
      cizgi(c, [[7, 3], [13, 3]], g, 1.8);
    } else {
      egri(c, [[-7, -10], [6, -12], [22, -10], [27, -6], [28, 1], [24, 8], [10, 12], [-6, 10]]);
      boya(c, T, 2.5);
      cizgi(c, [[14, -5], [26, -4]], g, 1.8);
      cizgi(c, [[14, 1], [27, 2]], g, 1.8);
      cizgi(c, [[13, 6], [23, 7]], g, 1.6);
      egri(c, [[-1, -9], [7, -18], [13, -16], [9, -7]]);
      boya(c, T, 2.3);
    }
    c.restore();
  }
  function kepce(c, x, y, r) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0, 16);
    c.lineTo(0, -58);
    c.quadraticCurveTo(0, -72, 6, -78);
    c.strokeStyle = INK;
    c.lineWidth = 9;
    c.stroke();
    c.strokeStyle = "#ccd1d5";
    c.lineWidth = 4.4;
    c.stroke();
    egri(c, [[-8, -98], [30, -98], [27, -78], [11, -68], [-5, -78]]);
    boya(c, grad(c, -98, -68, "#eff2f4", "#aeb6bb"), 2.6);
    elips(c, 11, -98, 19, 5.5);
    boya(c, "#818a90", 2.4);
    elips(c, 0, 17, 3.6);
    boya(c, "#e8ecee", 2);
    c.restore();
  }
  function babaanneCiz(c, s2) {
    const G = GIYSI[s2.tip], I = IFADE[s2.ifade] || IFADE.sevecen, t = s2.t || 0;
    const cy = Math.cos(s2.yaw), sy = Math.sin(s2.yaw), on = cy > 0, w = (1 - 0.26 * Math.abs(sy)) * G.govde;
    const nefes = Math.sin(t * 1.9) * 1.3;
    c.save();
    c.lineJoin = c.lineCap = "round";
    c.translate(0, -(s2.zipla || 0));
    const elb = G.elbise(c), kalin = G.kol;
    const omuz = (i) => [i * 88 * w + sy * 6, 34 + nefes];
    const poz = s2.poz || "sofra";
    const eller = pozlar(poz, t, s2, w);
    const kolCiz = (i) => {
      const k = i < 0 ? 0 : 1, h = eller[k];
      if (!h) return;
      uzuv(c, omuz(i), [h.x * (h.sabit ? 1 : w), h.y + nefes * 0.5], 70, 64, h.yon ?? (i < 0 ? 1 : -1), elb, (H, a) => {
        if (h.esya === "kepce") {
          kepce(c, H[0], H[1], h.aci || 0);
          el(c, H, a, G.ten, "yumruk", i);
        } else if (h.esya) {
          h.esya(c, H, a);
          el(c, H, a, G.ten, h.tip || "acik", i);
        } else el(c, H, a, G.ten, h.tip || "acik", h.ayna ?? i);
        if (G.bilezik) for (let j = 0; j < 4; j++) {
          c.save();
          c.translate(...H);
          c.rotate(a);
          elips(c, -13 - j * 5, 0, 3, kalin * 0.37);
          c.strokeStyle = INK;
          c.lineWidth = 5;
          c.stroke();
          c.strokeStyle = "#d3b570";
          c.lineWidth = 2.6;
          c.stroke();
          c.restore();
        }
      }, kalin, G.ten);
    };
    if (!on) {
      kolCiz(-1);
      kolCiz(1);
    }
    govde(c, G, w, sy, cy, nefes, elb, s2);
    if (on) {
      for (const i of [-1, 1]) if (!eller[i < 0 ? 0 : 1]?.ustte) kolCiz(i);
    }
    kafa(c, G, I, s2, cy, sy, nefes);
    if (on) {
      for (const i of [-1, 1]) if (eller[i < 0 ? 0 : 1]?.ustte) kolCiz(i);
    }
    c.restore();
  }
  function pozlar(p, t, s2, w) {
    const q = Math.sin(t * 2.2), son2 = s2.pozT ?? 1;
    switch (p) {
      case "kepce":
        return [{ x: -98, y: 128, tip: "yumruk" }, { x: 124, y: -26 + q * 4, esya: "kepce", aci: 0.2 + q * 0.06, yon: 1, sabit: 1 }];
      case "ver":
        return [{ x: -46, y: lerp(120, 150, ease(son2)), tip: "acik" }, { x: 60, y: lerp(60, 146, ease(son2)), esya: "kepce", aci: lerp(0.2, -2, ease(son2)) }];
      case "bel":
        return [{ x: -82, y: 122, tip: "yumruk", yon: 1 }, { x: 82, y: 122, tip: "yumruk", yon: -1 }];
      case "isaret":
        return [{ x: -82, y: 122, tip: "yumruk" }, { x: 112 + Math.sin(t * 11) * 7, y: -34, tip: "isaret", ustte: 1, sabit: 1, yon: 1 }];
      case "yanak":
        return [{ x: -58, y: -58 + q * 1.5, ustte: 1, sabit: 1, yon: -1 }, { x: 58, y: -58 + q * 1.5, ustte: 1, sabit: 1, yon: 1 }];
      case "kavusuk":
        return [{ x: 54, y: 92, tip: "yumruk", ustte: 1 }, { x: -52, y: 84, tip: "yumruk", ustte: 1 }];
      case "dua":
        return [{ x: -10, y: 70 + q * 2, ustte: 1, sabit: 1 }, { x: 10, y: 70 + q * 2, ustte: 1, sabit: 1 }];
      case "karistir":
        return [{ x: -66, y: 118, yon: 1 }, { x: 48 + Math.cos(t * 6) * 10, y: 84 + Math.sin(t * 6) * 5, yon: -1 }];
      case "el":
        return [{ x: -60, y: 146 }, { x: 122 + Math.sin(t * 8) * 6, y: -52, tip: "acik", sabit: 1, yon: 1 }];
      case "telefon":
        return [{ x: -72, y: 140 }, { x: 70, y: -62, ustte: 1, sabit: 1, tip: "yumruk", yon: 1 }];
      default:
        return [{ x: -60, y: 148 + q }, { x: 60, y: 148 - q }];
    }
  }
  function govde(c, G, w, sy, cy, n, elb, s2) {
    const on = cy > 0, k = sy * 10;
    const sil = [[-24 * w, -20], [-58 * w, 2 + n], [-94 * w, 22 + n], [-108 * w, 70], [-112 * w, 130], [-116 * w, 200], [0, 214], [116 * w, 200], [112 * w, 130], [108 * w, 70], [94 * w, 22 + n], [58 * w, 2 + n], [24 * w, -20]];
    egri(c, sil);
    boya(c, elb, 3);
    egri(c, sil);
    icinde(c, () => {
      c.fillStyle = "rgba(50,10,20,.16)";
      elips(c, 0, 8, 62, 30);
      c.fill();
      if (on) {
        const x0 = k * 1.6;
        if (G.ustluk) {
          egri(c, [[x0 - 22, -24], [x0 + 22, -24], [x0 + 26, 40], [x0 + 12, 220], [x0 - 12, 220], [x0 - 26, 40]]);
          boya(c, G.ustluk, 2.4);
          for (const i of [-1, 1]) {
            egri(c, [[x0 + i * 20, -22], [x0 + i * 52, 0], [x0 + i * 46, 60], [x0 + i * 13, 122], [x0 + i * 22, 52]], true, 0.35);
            boya(c, elb, 2.5);
            c.save();
            c.setLineDash([5, 3]);
            cizgi(c, [[x0 + i * 24, -4], [x0 + i * 24, 54], [x0 + i * 13, 122], [x0 + i * 13, 220]], G.yelekKenar, 3);
            c.restore();
          }
          for (let j = 0; j < 2; j++) {
            elips(c, x0 + 26, 138 + j * 30, 5);
            boya(c, "#dcc891", 2);
          }
        }
        if (G.yelek) {
          const y = G.yelek(c);
          for (const i of [-1, 1]) {
            egri(c, [[x0 + i * 26, -14], [i * 66 * w, -4], [i * 92 * w, 30], [i * 100 * w, 110], [i * 110 * w, 220], [x0 + i * 40, 220], [x0 + i * 48, 90], [x0 + i * 44, 40]], true, 0.4);
            boya(c, y, 2.6);
            cizgi(c, [[x0 + i * 26, -14], [x0 + i * 44, 40], [x0 + i * 48, 90], [x0 + i * 40, 220]], G.yelekKenar, 5.5);
          }
        }
        if (G.onluk) {
          const o = typeof G.onluk === "function" ? G.onluk(c) : G.onluk;
          egri(c, [[x0 - 34, 46], [x0, 50], [x0 + 34, 46], [x0 + 42, 100], [x0 + 70, 118], [x0 + 80, 230], [x0 - 80, 230], [x0 - 70, 118], [x0 - 42, 100]], true, 0.35);
          boya(c, o, 2.6);
          cizgi(c, [[x0 - 34, 46], [x0 - 26, 10], [x0 - 22, -14]], INK, 7);
          cizgi(c, [[x0 - 34, 46], [x0 - 26, 10], [x0 - 22, -14]], typeof G.onluk === "string" ? G.onluk : "#261a18", 3.4);
          cizgi(c, [[x0 + 34, 46], [x0 + 26, 10], [x0 + 22, -14]], INK, 7);
          cizgi(c, [[x0 + 34, 46], [x0 + 26, 10], [x0 + 22, -14]], typeof G.onluk === "string" ? G.onluk : "#261a18", 3.4);
          if (G.nakis) nakis(c, x0, 84, G.nakis);
          cizgi(c, [[x0 - 74, 122], [x0, 114], [x0 + 74, 122]], "rgba(59,26,28,.35)", 2.2);
        }
      } else {
        const x0 = -k * 1.6;
        if (G.yelek) {
          egri(c, [[-30, -18], [-70 * w, -4], [-94 * w, 32], [-102 * w, 120], [-108 * w, 220], [108 * w, 220], [102 * w, 120], [94 * w, 32], [70 * w, -4], [30, -18]], true, 0.4);
          boya(c, G.yelek(c), 2.6);
        } else cizgi(c, [[x0, -10], [x0 + 2, 210]], "rgba(59,26,28,.35)", 2.4);
        if (G.onluk) {
          const o = typeof G.onluk === "string" ? G.onluk : "#b45c52";
          cizgi(c, [[-112 * w, 112], [x0, 118], [112 * w, 112]], INK, 13);
          cizgi(c, [[-112 * w, 112], [x0, 118], [112 * w, 112]], o, 8.4);
          for (const i of [-1, 1]) {
            egri(c, [[x0, 120], [x0 + i * 12, 160], [x0 + i * 25, 176], [x0 + i * 29, 160], [x0 + i * 9, 126]]);
            boya(c, o, 2.4);
            egri(c, [[x0, 118], [x0 + i * 18, 98], [x0 + i * 37, 101], [x0 + i * 36, 125], [x0 + i * 17, 129]]);
            boya(c, o, 2.4);
            cizgi(c, [[x0 + i * 9, 117], [x0 + i * 24, 112]], "rgba(59,26,28,.4)", 2);
          }
          elips(c, x0, 118, 7, 8);
          boya(c, o, 2.4);
        }
      }
    });
    egri(c, sil);
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.stroke();
    if (on) {
      egri(c, [[-22, -34], [22, -34], [25, -8], [k, 6], [-25, -8]]);
      boya(c, G.ten[1], 2.4);
      if (G.inci) {
        for (let j = -5; j <= 5; j++) {
          const x = k + j * 7.4, y = 8 - j * j * 0.95 + 8;
          elips(c, x, y, 5);
          boya(c, "#fdfcf8", 2);
          c.fillStyle = "rgba(255,255,255,.9)";
          elips(c, x - 1.4, y - 1.6, 1.3);
          c.fill();
        }
      }
    } else {
      egri(c, [[-20, -34], [20, -34], [24, -6], [0, 0], [-24, -6]]);
      boya(c, G.ten[1], 2.4);
    }
  }
  function nakis(c, x, y, r) {
    c.save();
    c.translate(x, y);
    const P3 = ["..rr..", ".rRRr.", "rRrrRr", ".rRRr.", "g.rr.g", "gg.ggg", ".gg.g."], u2 = 5;
    P3.forEach((s2, j) => [...s2].forEach((k, i) => {
      if (k === ".") return;
      c.strokeStyle = k === "g" ? r[1] : k === "R" ? r[0] + "aa" : r[0];
      c.lineWidth = 1.8;
      const a = (i - 3) * u2, b = (j - 3) * u2;
      c.beginPath();
      c.moveTo(a + 0.6, b + 0.6);
      c.lineTo(a + u2 - 0.6, b + u2 - 0.6);
      c.moveTo(a + u2 - 0.6, b + 0.6);
      c.lineTo(a + 0.6, b + u2 - 0.6);
      c.stroke();
    }));
    c.restore();
  }
  function kafa(c, G, I, s2, cy, sy, n) {
    const t = s2.t || 0, yaw = s2.yaw, Y = G.yuz, bas = G.bas(c), on = cy > 0;
    c.save();
    c.translate(sy * 9, -88 + n * 0.9);
    c.rotate(s2.egim || 0);
    const a0 = clamp(-62 * D + yaw, -90 * D, 90 * D), a1 = clamp(62 * D + yaw, -90 * D, 90 * D);
    const xl = Y.en * Math.sin(a0), xr = Y.en * Math.sin(a1), yuzVar = xr - xl > 3;
    const orta = Math.abs(yaw) < 90 * D ? Y.en * Math.sin(yaw * 0.98) : Y.en * Math.sign(sy);
    arkaBas(c, G, bas, s2, cy, sy);
    if (yuzVar) {
      if (Math.abs(yaw) > 48 * D) {
        const b = Math.sign(sy), u2 = (Math.abs(yaw) - 48 * D) / (42 * D), x = b > 0 ? xr : xl;
        elips(c, x + b * G.burun * 0.5 * Math.min(1, u2) - b * 3, 15, G.burun, G.burun * 0.82, b * 0.3);
        boya(c, G.ten[0], 2.6);
      }
      const o = clamp(orta, xl + 3, xr - 3);
      const yuz = [[lerp(xl, xr, 0.5), Y.ust], [lerp(xl, xr, 0.16), Y.ust + 13], [xl, -4], [xl + (o - xl) * 0.08, 28], [lerp(xl, o, 0.45), Y.alt - 8], [o, Y.alt], [lerp(xr, o, 0.45), Y.alt - 8], [xr - (xr - o) * 0.08, 28], [xr, -4], [lerp(xl, xr, 0.84), Y.ust + 13]].map((q) => Math.abs(sy) > 0.35 ? [sinir(q[0], q[1], 4), q[1]] : q);
      egri(c, yuz);
      boya(c, rgrad(c, o - 8, -6, 8, 86, G.ten[0], G.ten[0], G.ten[1]), 2.8);
      egri(c, yuz);
      icinde(c, () => {
        if (G.ortu !== "fon") {
          c.fillStyle = G.sac;
          const p = (a) => Y.en * Math.sin(clamp(a * D + yaw, -90 * D, 90 * D));
          egri(c, [[p(-60), Y.ust - 8], [p(-46), -20], [p(-26), Y.ust + 15], [p(0), Y.ust + 7], [p(26), Y.ust + 15], [p(46), -20], [p(60), Y.ust - 8]]);
          boya(c, G.sac, 2.2);
          for (const i of [-38, -20, 20, 38]) cizgi(c, [[p(i * 0.55), Y.ust - 2], [p(i), Y.ust + 15]], "rgba(90,70,60,.35)", 1.6);
        }
        yuzOge(c, G, I, s2, yaw);
        c.fillStyle = "rgba(80,20,20,.13)";
        c.beginPath();
        c.rect(-90, Y.ust - 20, 180, 20 + 12);
        c.fill();
      });
      egri(c, yuz);
      c.strokeStyle = INK;
      c.lineWidth = 2.8;
      c.stroke();
    }
    onBas(c, G, bas, s2, cy, sy, xl, xr, yuzVar);
    if (yuzVar) {
      gozlukCiz(c, G, yaw, s2);
      kaslar(c, G, I, yaw);
    }
    if (I.yas && on && s2.yas) damla(c, 30 * cy, 14 + t * 22 % 34, 5);
    c.restore();
  }
  var damla = (c, x, y, r) => {
    c.beginPath();
    c.moveTo(x, y - r * 1.7);
    c.quadraticCurveTo(x + r * 1.3, y, x, y + r);
    c.quadraticCurveTo(x - r * 1.3, y, x, y - r * 1.7);
    boya(c, "#afd5e5", 2);
  };
  function yuzOge(c, G, I, s2, yaw) {
    const Y = G.yuz, R = Y.en, t = s2.t || 0;
    const yer = (a, y, f2) => {
      const v = Math.cos(a * D + yaw);
      if (v < 0.12) return;
      c.save();
      c.translate(R * 0.98 * Math.sin(a * D + yaw), y);
      c.scale(Math.max(0.2, v), 1);
      f2();
      c.restore();
    };
    for (const a of [-36, 36]) yer(a, 22, () => {
      c.globalAlpha = 0.5 * I.al;
      c.fillStyle = rgrad(c, 0, 0, 1, 17, G.yanak, G.yanak + "00");
      elips(c, 0, 0, 17, 13);
      c.fill();
      c.globalAlpha = 1;
    });
    yer(0, Y.ust + 25, () => {
      cizgi(c, [[-15, 0], [0, -2], [15, 0]], G.ten[2] + "88", 1.7);
    });
    for (const i of [-1, 1]) yer(i * 21, 34, () => cizgi(c, [[-i * 3, -11], [i * 3, -2], [i * 1, 8]], G.ten[2] + "aa", 1.9));
    const kirp = s2.kirp || 0;
    for (const i of [-1, 1]) yer(i * 23, -5, () => {
      const rx = 11.2, ry = 11.8;
      cizgi(c, [[i * 15, -3], [i * 20, -6]], G.ten[2] + "99", 1.6);
      cizgi(c, [[i * 15, 2], [i * 21, 2]], G.ten[2] + "99", 1.6);
      if (I.alt >= 0.95 || kirp > 0.8) {
        const m = I.alt >= 0.95 ? -1 : 1;
        cizgi(c, [[-10, 1 - m * -2], [0, m * 5], [10, 1 - m * -2]], INK, 3.4);
        if (G.ruj) for (const j of [-1, 1]) cizgi(c, [[i * 9, 2], [i * 14, -1 + j * 2]], INK, 1.8);
      } else {
        elips(c, 0, 0, rx, ry);
        boya(c, "#fdfcf9", 2.2);
        elips(c, 0, 0, rx, ry);
        icinde(c, () => {
          const gx = clamp(s2.gozx || 0, -1, 1) * 4.4, gy = clamp(s2.gozy || 0, -1, 1) * 4.2, b = 7.6 * (I.bebek || 1);
          elips(c, gx, gy, b);
          c.fillStyle = G.goz;
          c.fill();
          elips(c, gx, gy, b * 0.56);
          c.fillStyle = "#140c0c";
          c.fill();
          elips(c, gx - b * 0.36, gy - b * 0.4, b * 0.3);
          c.fillStyle = "#fff";
          c.fill();
          elips(c, gx + b * 0.35, gy + b * 0.35, b * 0.14);
          c.fill();
          const ka = lerp(I.kapak, 1, kirp) * (ry * 2 + 2), al = I.alt * ry * 1.1, eg = I.kas[1] * D * i * 0.5;
          c.save();
          c.rotate(eg);
          c.fillStyle = G.ruj ? "#b094ab" : G.ten[1];
          c.fillRect(-16, -ry - 6, 32, ka + 5);
          cizgi(c, [[-16, -ry - 1 + ka], [16, -ry - 1 + ka]], INK, 2.6);
          c.restore();
          if (al > 0) {
            c.fillStyle = G.ten[0];
            elips(c, 0, ry + 14 - al, 19, 14);
            c.fill();
            cizgi(c, [[-10, ry - al + 3], [0, ry - al], [10, ry - al + 3]], G.ten[2], 1.8);
          }
        });
        elips(c, 0, 0, rx, ry);
        c.strokeStyle = INK;
        c.lineWidth = 2.3;
        c.stroke();
        if (G.ruj) for (const j of [0, 1]) cizgi(c, [[i * (8.5 + j * 2), -7 + j * 4], [i * (14 + j * 1.5), -11 + j * 5]], INK, 2);
        cizgi(c, [[-8, ry + 4], [0, ry + 5.5], [8, ry + 4]], G.ten[2] + "88", 1.7);
      }
    });
    const kon = s2.kon || 0;
    yer(0, 37, () => agiz(c, G, kon > 0.04 ? I.agiz === "kizgin" ? "bagir" : I.agiz === "uzgun" ? "uzgunkonus" : "konus" : I.agiz, kon, t));
    if (Math.abs(yaw) < 80 * D) yer(0, 15, () => {
      const b = G.burun;
      egri(c, [[-b * 0.42, -b * 1.1], [b * 0.42, -b * 1.1], [b * 0.92, 0.5], [b * 0.5, b * 0.72], [-b * 0.5, b * 0.72], [-b * 0.92, 0.5]]);
      c.fillStyle = G.ten[0];
      c.fill();
      elips(c, 0, 1, b * 0.86, b * 0.72);
      c.fillStyle = rgrad(c, -2, -2, 1, b, G.ten[0], G.ten[1]);
      c.fill();
      cizgi(c, [[-b * 0.92, -1], [-b * 0.8, b * 0.6], [0, b * 0.82], [b * 0.8, b * 0.6], [b * 0.92, -1]], INK, 2.3);
      c.fillStyle = "rgba(255,255,255,.55)";
      elips(c, -b * 0.28, -b * 0.22, b * 0.24, b * 0.16, -0.4);
      c.fill();
    });
    if (G.kas === "#362c2a") yer(33, 34, () => {
      c.fillStyle = "#412921";
      elips(c, 0, 0, 2.4);
      c.fill();
    });
  }
  function kaslar(c, G, I, yaw) {
    const R = G.yuz.en;
    const yer = (a, y, f2) => {
      const v = Math.cos(a * D + yaw);
      if (v < 0.16) return;
      c.save();
      c.translate(R * 0.98 * Math.sin(a * D + yaw), y);
      c.scale(Math.max(0.25, v), 1);
      f2();
      c.restore();
    };
    for (const i of [-1, 1]) yer(i * 23, -25 + I.kas[0] + (I.tekKas && i > 0 ? -7 : 0), () => {
      c.save();
      c.rotate(I.kas[1] * D * i);
      const k = G.kas === "#362c2a" ? 8.4 : G.kas === "#685c56" ? 7.4 : G.ruj ? 4.6 : 7;
      egri(c, [[-12, 2], [-5, -k * 0.6], [6, -k * 0.5], [13, 2], [5, k * 0.42], [-6, k * 0.45]]);
      boya(c, G.kas, 1.7);
      c.restore();
    });
  }
  function agiz(c, G, tip, k, t) {
    const dudak = G.ruj || "#aa726e", ic = "#6d3237";
    const ac2 = (w, h, y = 0, dis = 1, egim = 0) => {
      egri(c, [[-w, y + egim], [0, y - h * 0.28 - egim * 0.3], [w, y + egim], [w * 0.66, y + h * 0.72], [0, y + h], [-w * 0.66, y + h * 0.72]], true, 0.5);
      boya(c, ic, G.ruj ? 4 : 2.6, G.ruj || INK);
      egri(c, [[-w, y + egim], [0, y - h * 0.28 - egim * 0.3], [w, y + egim], [w * 0.66, y + h * 0.72], [0, y + h], [-w * 0.66, y + h * 0.72]], true, 0.5);
      icinde(c, () => {
        c.fillStyle = "#d2898e";
        elips(c, 0, y + h * 1.02, w * 0.62, h * 0.42);
        c.fill();
        if (dis) {
          c.fillStyle = "#fcf9f3";
          kutu(c, -w * 0.56, y - h * 0.4, w * 1.12, h * 0.42, 3);
          c.fill();
          if (!G.ruj) {
            c.fillStyle = "#d3b570";
            c.fillRect(w * 0.2, y - h * 0.4, w * 0.25, h * 0.42);
          }
        }
      });
    };
    switch (tip) {
      case "gulus":
        egri(c, [[-15, -3], [0, 5], [15, -3], [8, 7], [0, 9.5], [-8, 7]]);
        boya(c, G.ruj ? dudak : "#b98880", 2.3);
        cizgi(c, [[-18, -5], [-14, -2]], INK, 2.4);
        cizgi(c, [[18, -5], [14, -2]], INK, 2.4);
        break;
      case "sirit":
        cizgi(c, [[-13, 3], [0, 6], [12, 1], [18, -6]], INK, 3);
        cizgi(c, [[-4, 10], [5, 10]], G.ten[2], 1.8);
        break;
      case "duz":
        cizgi(c, [[-11, 2], [0, 1], [11, 2]], INK, 3);
        if (G.ruj) cizgi(c, [[-8, 3], [0, 3.6], [8, 3]], dudak, 3.4);
        break;
      case "buzuk":
        egri(c, [[-7, 0], [0, -4], [7, 0], [5, 6], [0, 8], [-5, 6]]);
        boya(c, dudak, 2.3);
        cizgi(c, [[-3, 1], [3, 1]], INK, 1.8);
        break;
      case "o":
        ac2(9, 17, -3, 0);
        break;
      case "kizgin":
        cizgi(c, [[-14, 7], [-6, 1], [0, 4], [6, 0], [14, 6]], INK, 3.2);
        break;
      case "uzgun":
        cizgi(c, [[-12, 8], [0, 1], [12, 8]], INK, 3);
        cizgi(c, [[-5, 11], [5, 11]], G.ten[2], 1.9);
        break;
      case "kahkaha":
        ac2(17, 17, -3);
        break;
      case "bagir":
        ac2(15, 6 + k * 18, -2, 1, 2);
        break;
      case "uzgunkonus":
        ac2(10, 3 + k * 10, 1, 0, 3);
        break;
      default:
        ac2(11 + k * 3, 3 + k * 14, 0);
    }
  }
  function arkaBas(c, G, bas, s2, cy, sy) {
    if (G.ortu === "fon") {
      const d = Math.sin((s2.t || 0) * 2) * 0.8;
      const p2 = [[0, -84], [38, -80], [68, -54], [80, -14], [82, 24], [70, 52], [44, 58], [0, 50], [-44, 58], [-70, 52], [-82, 24], [-80, -14], [-68, -54], [-38, -80]];
      egri(c, p2);
      boya(c, rgrad(c, -20, -50, 10, 120, "#ecdfbd", "#d6bf8d", "#b99f73"), 3);
      for (const [a, b, e] of [[-52, -52, -70], [-30, -68, -46], [30, -68, 46], [52, -52, 70]]) cizgi(c, [[a * 0.7, b], [a, b + 40], [e, 30 + d]], "rgba(150,100,35,.45)", 2.6);
      return;
    }
    const p = [[0, -76], [34, -70], [60, -46], [70, -8], [66, 30], [46, 58], [0, 68], [-46, 58], [-66, 30], [-70, -8], [-60, -46], [-34, -70]];
    egri(c, p);
    boya(c, bas, 3);
    egri(c, p);
    icinde(c, () => {
      c.fillStyle = rgrad(c, -22, -40, 20, 110, "rgba(255,255,255,.22)", "rgba(255,255,255,0)", "rgba(60,10,30,.26)");
      c.fillRect(-90, -90, 180, 180);
      if (cy < 0) {
        const x = -sy * 40;
        egri(c, [[-72, 10], [x, 26], [72, 10], [40, 60], [x, 74], [-40, 60]], true, 0.3);
        c.fillStyle = "rgba(60,10,30,.12)";
        c.fill();
        cizgi(c, [[-70, 8], [x, 24], [70, 8]], "rgba(59,26,28,.4)", 2.2);
      }
    });
    if (cy < 0.2) {
      const x = -sy * 26, k = clamp(0.2 - cy, 0, 1);
      egri(c, [[x - 40 * k, 44], [x, 40], [x + 40 * k, 44], [x + 22 * k, 74], [x, 104], [x - 22 * k, 74]], true, 0.35);
      boya(c, bas, 2.8);
      if (G.oya) for (let j = -4; j <= 4; j++) {
        const q = Math.abs(j) / 4;
        elips(c, x + j * 8.5 * k, 104 - q * 46, 3.2);
        boya(c, G.oya[(j + 4) % 2], 1.5);
      }
      if (G.ortu === "cenealti" || G.ortu === "altinli") {
        cizgi(c, [[x - 26 * k, 40], [x, 47], [x + 26 * k, 40]], "rgba(59,26,28,.35)", 2);
      }
    }
  }
  function onBas(c, G, bas, s2, cy, sy, xl, xr, yuzVar) {
    const Y = G.yuz, yaw = s2.yaw, t = s2.t || 0;
    const kes = Math.abs(sy) > 0.35 ? sinir : (x) => x;
    const P3 = (a, y, r = Y.en + 5) => [kes(r * Math.sin(clamp(a * D + yaw, -93 * D, 93 * D)), y, G.ortu === "fon" ? -9 : r > Y.en + 2 ? 0.5 : 4), y];
    if (G.ortu === "fon") {
      if (yuzVar) {
        const kapa = [P3(-74, -8, 66), P3(-66, Y.ust - 6, 64), P3(-20, Y.ust - 18, 62), P3(40, Y.ust - 12, 64), P3(74, -10, 66), P3(66, 4, 62), P3(52, -22, 60), P3(18, Y.ust + 9, 60), P3(-26, Y.ust + 17, 60), P3(-58, -10, 61)];
        egri(c, kapa);
        boya(c, rgrad(c, -10, -60, 6, 90, "#f1e7c9", "#dcc89c", "#c5ad81"), 2.8);
        cizgi(c, [P3(-52, -18, 62), P3(-10, Y.ust - 1, 62), P3(38, Y.ust - 5, 62)], "rgba(150,100,35,.5)", 2.2);
        for (const i of [-1, 1]) {
          const q = P3(i * 80, 28, 66), v = Math.cos(i * 80 * D + yaw);
          if (v > -0.3) {
            elips(c, q[0], q[1] + 2, 6.4);
            boya(c, "#fdfcf8", 2.2);
          }
        }
      } else {
        egri(c, [[-60, 20], [0, 34], [60, 20], [52, 60], [0, 72], [-52, 60]], true, 0.4);
        boya(c, "#ccb381", 2.6);
        cizgi(c, [[-30, 30], [-26, 62]], "rgba(150,100,35,.5)", 2.2);
        cizgi(c, [[28, 30], [24, 62]], "rgba(150,100,35,.5)", 2.2);
        cizgi(c, [[0, 34], [0, 68]], "rgba(150,100,35,.5)", 2.2);
      }
      if (s2.ozel === "yilbasi") noelsiz(c, 0, -76, t);
      return;
    }
    if (yuzVar) {
      const dis = [P3(0, Y.ust - 25), P3(-40, Y.ust - 12), P3(-70, -10), P3(-72, 24), P3(-46, Y.alt - 2), P3(0, Y.alt + 9)];
      const dis2 = [P3(46, Y.alt - 2), P3(72, 24), P3(70, -10), P3(40, Y.ust - 12)];
      c.beginPath();
      egri(c, [...dis, ...dis2], true, 0.5, false);
      const ust = G.ortu === "kesan" ? 9 : 5;
      egri(c, [P3(0, Y.ust + ust, Y.en), P3(38, Y.ust + ust + 7, Y.en), P3(60, -8, Y.en), P3(60, 24, Y.en - 2), P3(38, Y.alt - 14, Y.en - 4), P3(0, Y.alt - 3, Y.en), P3(-38, Y.alt - 14, Y.en - 4), P3(-60, 24, Y.en - 2), P3(-60, -8, Y.en), P3(-38, Y.ust + ust + 7, Y.en)], true, 0.5, false);
      c.fillStyle = bas;
      c.fill("evenodd");
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.stroke();
      if (G.oya) for (let a = -66; a <= 66; a += 11) {
        const v = Math.cos(a * D + yaw);
        if (v < 0.16) continue;
        const u2 = Math.abs(a) / 66, y = lerp(Y.ust + ust + 1, -2, u2 * u2 * u2 + u2 * 0.12), q = P3(a, y, Y.en - 1);
        elips(c, q[0], q[1] + 2.5, 3.3 * Math.max(0.5, v), 3.5);
        boya(c, G.oya[Math.round((a + 66) / 11) % 2], 1.6);
      }
      if (G.ortu === "altinli") for (let a = -44; a <= 44; a += 11) {
        const v = Math.cos(a * D + yaw);
        if (v < 0.2) continue;
        const q = P3(a, Y.ust + 14 + Math.abs(a) * 0.2, Y.en - 1);
        c.save();
        c.translate(q[0], q[1]);
        c.scale(v, 1);
        elips(c, 0, 0, 5.6);
        boya(c, "#dfc377", 1.9);
        cizgi(c, [[-2, -1.6], [2, -1.6]], "#ad8739", 1.4);
        c.restore();
      }
      const cx = P3(0, Y.alt + 9, 40);
      if (Math.cos(yaw) > 0.05 && G.ortu !== "kesan") {
        const x = cx[0], y = Y.alt + 9;
        for (const i of [-1, 1]) {
          const sal = Math.sin(t * 2 + i) * 1.5;
          egri(c, [[x, y], [x + i * 15, y + 7], [x + i * 28 + sal, y + 30], [x + i * 17 + sal, y + 35], [x + i * 5, y + 15]]);
          boya(c, bas, 2.5);
          if (G.oya) {
            elips(c, x + i * 23 + sal, y + 34, 3);
            boya(c, G.oya[0], 1.5);
          }
        }
        elips(c, x, y + 2, 8.5, 7.5);
        boya(c, bas, 2.5);
      }
    }
    if (G.ortu === "kesan") {
      if (yuzVar) {
        egri(c, [P3(-72, Y.ust + 6, 66), P3(-30, Y.ust - 9, 66), P3(30, Y.ust - 9, 66), P3(72, Y.ust + 6, 66), P3(68, Y.ust + 22, 64), P3(28, Y.ust + 10, 64), P3(-28, Y.ust + 10, 64), P3(-68, Y.ust + 22, 64)], true, 0.4);
        boya(c, "#e8ddc7", 2.5);
        for (let a = -54; a <= 54; a += 18) {
          const v = Math.cos(a * D + yaw);
          if (v < 0.2) continue;
          const q = P3(a, Y.ust + 2 + Math.abs(a) * 0.13, 65);
          c.save();
          c.translate(...q);
          c.scale(v, 1);
          cicek(c, 0, 0, 5, "#ab514c", "#cb9d65");
          c.restore();
        }
      }
    }
    if (G.ortu === "hasir") {
      const x = sy * 4;
      elips(c, x, -50, 98, 21);
      boya(c, grad(c, -72, -28, "#dbc798", "#c6ac7b"), 3);
      c.save();
      elips(c, x, -50, 98, 21);
      icinde(c, () => {
        for (let i = 1; i < 5; i++) {
          elips(c, x, -52, 98 - i * 9, 21 - i * 2.6);
          c.strokeStyle = "rgba(140,90,25,.35)";
          c.lineWidth = 1.6;
          c.stroke();
        }
      });
      c.restore();
      const tep = [[x - 53, -55], [x - 48, -92], [x - 20, -108], [x + 20, -108], [x + 48, -92], [x + 53, -55], [x, -46]];
      egri(c, tep, true, 0.45);
      boya(c, desen(c, "hasir", 12, 12, (k, w, h) => {
        k.fillStyle = "#d5bf8a";
        k.fillRect(0, 0, w, h);
        k.strokeStyle = "#bda171";
        k.lineWidth = 1.5;
        k.beginPath();
        k.moveTo(0, 3);
        k.lineTo(6, 3);
        k.moveTo(6, 9);
        k.lineTo(12, 9);
        k.moveTo(3, 6);
        k.lineTo(3, 12);
        k.moveTo(9, 0);
        k.lineTo(9, 6);
        k.stroke();
      }), 3);
      egri(c, tep, true, 0.45);
      icinde(c, () => {
        egri(c, [[x - 60, -74], [x, -64], [x + 60, -74], [x + 60, -52], [x, -42], [x - 60, -52]], true, 0.3);
        boya(c, "#4e7aa2", 2.4);
      });
      const v = Math.sin(38 * D + yaw), g = Math.cos(38 * D + yaw);
      if (g > -0.1) {
        c.save();
        c.translate(x + 52 * v, -62);
        c.scale(Math.max(0.4, g), 1);
        yaprak(c, 6, 4, 20, 0.5, "#6c8f54");
        yaprak(c, -4, 5, 18, 2.4, "#6c8f54");
        cicek(c, 0, 0, 15, "#d07986", "#e3ca86", 5, 0.3);
        c.restore();
      }
    }
    if (s2.ozel === "yilbasi") noelsiz(c, 0, G.ortu === "hasir" ? -104 : -70, t);
  }
  function noelsiz(c, x, y, t) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.12);
    egri(c, [[-36, 6], [-30, -20], [-6, -38], [16, -34], [34, -10], [36, 6], [0, 0]], true, 0.5);
    boya(c, orgu(c, "bere", "#b8535e", "#9a3946"), 2.8);
    egri(c, [[-40, 4], [0, -6], [40, 4], [40, 16], [0, 6], [-40, 16]], true, 0.4);
    boya(c, orgu(c, "bere2", "#fbf7ee", "#d9d0bd"), 2.6);
    elips(c, 6 + Math.sin(t * 3) * 1.5, -42, 11);
    boya(c, "#fbf7ee", 2.6);
    c.restore();
  }
  function gozlukCiz(c, G, yaw, s2) {
    if (!G.gozluk) return;
    const R = G.yuz.en * 0.99, r = G.gozlukRenk, g = G.gozluk, pr = [];
    for (const i of [-1, 1]) {
      const a = i * 23 * D + yaw, v = Math.cos(a), x = R * Math.sin(clamp(a, -100 * D, 100 * D));
      if (v < -0.18) continue;
      const kx2 = Math.max(0.12, v);
      c.save();
      c.translate(x, g === "yarim" ? 6 : -4);
      c.scale(kx2, 1);
      c.beginPath();
      if (g === "yuvarlak") c.arc(0, 0, 18.5, 0, TAU);
      else if (g === "yarim") {
        c.moveTo(-15, -3);
        c.lineTo(15, -3);
        c.quadraticCurveTo(16, 11, 0, 12);
        c.quadraticCurveTo(-16, 11, -15, -3);
        c.closePath();
      } else {
        c.moveTo(i * -15, -8);
        c.quadraticCurveTo(0, -13, i * 23, -18);
        c.quadraticCurveTo(i * 22, 8, i * 6, 13);
        c.quadraticCurveTo(i * -14, 14, i * -15, -8);
        c.closePath();
      }
      c.fillStyle = "rgba(214,238,245,.07)";
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 5.4;
      c.stroke();
      c.strokeStyle = r;
      c.lineWidth = 2.8;
      c.stroke();
      if (g !== "yarim") {
        c.strokeStyle = "rgba(255,255,255,.85)";
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(0, 0, 14.6, 3.5, 4.1);
        c.stroke();
      }
      if (s2.parla) {
        const p = s2.parla;
        c.fillStyle = `rgba(255,255,255,${p * 0.95})`;
        elips(c, 0, 0, 17, 17);
        c.fill();
      }
      c.restore();
      pr.push([x, i, v]);
    }
    if (pr.length === 2) {
      const y = g === "yarim" ? 3 : -6;
      cizgi(c, [[pr[0][0] + 17 * pr[0][2], y], [(pr[0][0] + pr[1][0]) / 2, y - 5], [pr[1][0] - 17 * pr[1][2], y]], INK, 5);
      cizgi(c, [[pr[0][0] + 17 * pr[0][2], y], [(pr[0][0] + pr[1][0]) / 2, y - 5], [pr[1][0] - 17 * pr[1][2], y]], r, 2.4);
    }
  }

  // src/ekip.js
  var POST = {
    tekir: { a: "#c49260", b: "#dcaf7f", c: "#925e33", k: "#f9f0e0", goz: "#92ac66" },
    pamuk: { a: "#f5f2ec", b: "#ffffff", c: "#d7cec2", k: "#ffffff", goz: "#77a8c8" },
    duman: { a: "#838c97", b: "#a7aeb7", c: "#5d636b", k: "#e1e4e7", goz: "#d0b262" },
    zeytin: { a: "#343238", b: "#4c4952", c: "#1c1b20", k: "#4c4952", goz: "#b9c66c" },
    kaymak: { a: "#e7d9c1", b: "#f7eedc", c: "#795e48", k: "#f7eedc", goz: "#77a8c8", maske: 1 }
  };
  function kediCiz(c, s2) {
    const P3 = POST[s2.tur] || POST.tekir, t = s2.t, tok = s2.tok || 0, hal = s2.hal || "bekle";
    c.save();
    c.lineJoin = c.lineCap = "round";
    const gen = 1 + tok * 0.42, nef = Math.sin(t * 2.4) * 0.8;
    const k = Math.sin(t * (hal === "miyav" ? 9 : 2.1)) * 12;
    const ku = [[34 * gen, 44], [58 * gen, 30], [62 * gen + k * 0.3, 0], [52 * gen + k, -26], [60 * gen + k * 1.2, -42]];
    cizgi(c, ku, INK, 17);
    cizgi(c, ku, P3.a, 11.5);
    if (s2.tur !== "pamuk") cizgi(c, ku.slice(3), P3.c, 11);
    const g = [[0, -6], [27 * gen, 8], [40 * gen, 40 + nef], [40 * gen, 74], [0, 84], [-40 * gen, 74], [-40 * gen, 40 + nef], [-27 * gen, 8]];
    egri(c, g);
    boya(c, P3.a, 2.8);
    egri(c, g);
    icinde(c, () => {
      elips(c, 0, 52, 24 * gen, 38);
      c.fillStyle = P3.k;
      c.fill();
      if (!P3.maske && s2.tur !== "pamuk" && s2.tur !== "zeytin") for (const i of [-1, 1]) for (let j = 0; j < 3; j++) cizgi(c, [[i * 44 * gen, 26 + j * 15], [i * 28 * gen, 30 + j * 15]], P3.c, 5);
    });
    egri(c, g);
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.stroke();
    c.save();
    c.translate(0, -26 + nef + (hal === "ye" ? Math.sin(t * 22) * 2 : 0));
    c.rotate(hal === "igren" ? Math.sin(t * 20) * 0.09 : Math.sin(t * 1.3) * 0.03);
    for (const i of [-1, 1]) {
      const ku2 = hal === "miyav" ? 5 : Math.sin(t * 3 + i) * 1.2;
      egri(c, [[i * 12, -26], [i * 27, -51 + ku2], [i * 37, -14]], true, 0.25);
      boya(c, P3.maske ? P3.c : P3.a, 2.8);
      egri(c, [[i * 18, -26], [i * 27, -42 + ku2], [i * 31, -18]], true, 0.25);
      c.fillStyle = "#e3b0ad";
      c.fill();
    }
    const f2 = [[0, -34], [24, -29], [39, -8], [37, 13], [20, 27], [0, 29], [-20, 27], [-37, 13], [-39, -8], [-24, -29]];
    egri(c, f2);
    boya(c, rgrad(c, -8, -14, 5, 52, P3.b, P3.a), 2.8);
    egri(c, f2);
    icinde(c, () => {
      if (P3.maske) {
        elips(c, 0, 8, 25, 25);
        c.fillStyle = P3.c + "cc";
        c.fill();
      } else if (s2.tur === "tekir" || s2.tur === "duman") {
        for (const x of [-9, 0, 9]) cizgi(c, [[x, -36], [x * 0.8, -20]], P3.c, 4);
        for (const i of [-1, 1]) for (const y of [2, 11]) cizgi(c, [[i * 42, y], [i * 30, y + 2]], P3.c, 3.6);
      }
      for (const i of [-1, 1]) {
        elips(c, i * 9, 14, 12, 9.5);
        c.fillStyle = P3.maske ? "#826853" : P3.k;
        c.fill();
      }
    });
    egri(c, f2);
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.stroke();
    for (const i of [-1, 1]) {
      c.save();
      c.translate(i * 16, -4);
      if (hal === "ye" || hal === "tok" || s2.kirp > 0.7) cizgi(c, [[-7, 1], [0, hal === "igren" ? 4 : -4], [7, 1]], INK, 3);
      else if (hal === "igren") {
        cizgi(c, [[-i * 7, -4], [i * 3, 0]], INK, 3);
        cizgi(c, [[-i * 7, 4], [i * 3, 0]], INK, 3);
      } else {
        const b = hal === "miyav" ? 9.6 : 8.6;
        elips(c, 0, 0, b, b);
        boya(c, P3.goz, 2.3);
        const gx = clamp(s2.gozx || 0, -1, 1) * 3, gy = clamp(s2.gozy || 0, -1, 1) * 2.4;
        elips(c, gx, gy, 3.8 + (s2.istah || 0) * 2.4, 6.4);
        c.fillStyle = "#181010";
        c.fill();
        elips(c, gx - 1.6, gy - 2.8, 1.9);
        c.fillStyle = "#fff";
        c.fill();
      }
      c.restore();
    }
    egri(c, [[-4.6, 6], [4.6, 6], [0, 11]], true, 0.4);
    boya(c, "#e09ea0", 2);
    if (hal === "miyav") {
      egri(c, [[-9, 14], [0, 12], [9, 14], [6, 25], [-6, 25]]);
      boya(c, "#763239", 2.4);
      elips(c, 0, 23, 5, 3);
      c.fillStyle = "#e09da0";
      c.fill();
    } else if (hal === "ye") {
      elips(c, 0, 17, 6, 3 + Math.abs(Math.sin(t * 22)) * 4);
      boya(c, "#763239", 2.2);
    } else if (hal === "igren") {
      cizgi(c, [[-9, 18], [-3, 15], [3, 18], [9, 15]], INK, 2.4);
      egri(c, [[-4, 18], [4, 17], [4, 27], [-2, 27]]);
      boya(c, "#e09da0", 2);
    } else {
      cizgi(c, [[0, 11], [-1, 15], [-8, 17]], INK, 2.2);
      cizgi(c, [[0, 11], [1, 15], [8, 17]], INK, 2.2);
    }
    for (const i of [-1, 1]) for (const j of [-1, 0, 1]) cizgi(c, [[i * 20, 13 + j * 3], [i * 47, 11 + j * 8]], s2.tur === "zeytin" ? "#d0ccd6" : INK + "bb", 1.4);
    c.restore();
    egri(c, [[-22, 0], [0, 7], [22, 0], [22, 8], [0, 15], [-22, 8]], true, 0.4);
    boya(c, "#c25967", 2.3);
    elips(c, 0, 16, 6);
    boya(c, "#dbbc64", 2.2);
    cizgi(c, [[0, 16], [0, 20]], INK, 1.8);
    for (const i of [-1, 1]) {
      const y = 52 + (hal === "ye" ? Math.sin(t * 22 + i) * 3 : 0);
      elips(c, i * 18, y, 11, 8.5);
      boya(c, s2.tur === "zeytin" ? "#fff" : P3.k, 2.5);
      cizgi(c, [[i * 18 - 4, y + 2], [i * 18 - 4, y + 6]], INK, 1.6);
      cizgi(c, [[i * 18 + 4, y + 2], [i * 18 + 4, y + 6]], INK, 1.6);
    }
    c.restore();
  }
  function saksiCiz(c, s2) {
    const { t, dolu = 0, sars = 0, tip = "fatma" } = s2, b = 0.8 + dolu * 0.62;
    const sal = Math.sin(t * 1.6) * 0.025 + Math.sin(t * 34) * sars * 0.07;
    c.save();
    c.lineJoin = c.lineCap = "round";
    c.save();
    c.translate(0, -44);
    c.rotate(sal);
    c.scale(b, b);
    const yp = tip === "nevin" ? "#477058" : "#5c8c51", yk = tip === "nevin" ? "#649073" : "#82aa6f", ck = { fatma: "#d26d7c", hatce: "#f0eee6", nazife: "#d582a4", zekiye: "#d6b363", nevin: "#cb99d2" }[tip] || "#d26d7c";
    const D3 = [[-26, -14, -2.7], [26, -14, -0.4], [-17, -40, -2.2], [17, -42, -0.9], [0, -56, -1.57], [-31, -32, -2.6], [32, -34, -0.5]];
    D3.forEach(([x, y]) => {
      cizgi(c, [[0, 6], [x * 0.4, y * 0.5], [x, y]], INK, 6.4);
      cizgi(c, [[0, 6], [x * 0.4, y * 0.5], [x, y]], "#567945", 3);
    });
    const yap2 = (x, y, r, a, k) => {
      c.save();
      c.translate(x, y);
      c.rotate(a + Math.sin(t * 2 + x) * 0.04);
      egri(c, [[0, 0], [r * 0.4, -r * 0.56], [r * 0.95, -r * 0.34], [r * 1.12, 0], [r * 0.95, r * 0.34], [r * 0.4, r * 0.56]]);
      boya(c, k, 2.3);
      cizgi(c, [[2, 0], [r * 0.85, 0]], "rgba(20,50,20,.45)", 1.7);
      c.restore();
    };
    D3.forEach(([x, y, a], i) => {
      yap2(x * 0.55, y * 0.55, 21, a + 0.8, i % 2 ? yp : yk);
      yap2(x * 0.72, y * 0.72, 20, a - 0.7, i % 2 ? yk : yp);
    });
    const kac = 3 + Math.round(dolu * 4);
    D3.slice(0, kac).forEach(([x, y], i) => {
      for (const [u2, v] of [[-5, 2], [5, 2], [0, -5]]) {
        elips(c, x + u2, y + v, 7.4);
        boya(c, ck, 2);
      }
      cicek(c, x, y, 7, "#fff6", "#ecd99d");
    });
    if (dolu > 0.75) {
      c.save();
      c.translate(0, -22);
      for (const i of [-1, 1]) {
        cizgi(c, [[i * 9 - 4, -2], [i * 9 + 4, 2]], INK, 3);
        cizgi(c, [[i * 9 - 4, 2], [i * 9 + 4, -2]], INK, 3);
      }
      cizgi(c, [[-6, 11], [0, 8], [6, 11]], INK, 2.8);
      c.restore();
    }
    c.restore();
    const te = { fatma: ["#ccad62", "#b18a3a", "#a84350"], hatce: ["#56846b", "#3e6a52", "#f7eed7"], nazife: ["#f5f3ec", "#d0d5d7", "#47759f"], zekiye: ["#b5754a", "#854f2a", "#e6cf9d"], nevin: ["#fcf9f5", "#e0d5d2", "#baa169"] }[tip] || ["#ccad62", "#b18a3a", "#a84350"];
    egri(c, [[-29, -47], [29, -47], [27, 2], [0, 6], [-27, 2]], true, 0.18);
    boya(c, grad(c, -47, 6, te[0], te[0], te[1]), 2.8);
    c.save();
    egri(c, [[-29, -47], [29, -47], [27, 2], [0, 6], [-27, 2]], true, 0.18);
    icinde(c, () => {
      c.fillStyle = te[2];
      c.fillRect(-32, -38, 64, 4.5);
      c.fillRect(-32, -9, 64, 4.5);
      c.fillStyle = "rgba(255,255,255,.35)";
      c.fillRect(-22, -50, 6, 60);
      if (tip === "fatma" || tip === "zekiye") {
        for (const [x, y] of [[-5, -20], [6, -24], [5, -15]]) {
          elips(c, x, y, 5, 3.6, 0.5);
          boya(c, "#708647", 1.8);
        }
        yaprak(c, 0, -20, 13, -1.1, "#536a33");
      } else cicek(c, 0, -20, 11, te[2], "#ecd99d");
    });
    c.restore();
    elips(c, 0, -47, 29, 6.5);
    boya(c, "#432e24", 2.6);
    c.restore();
  }
  function dedeCiz(c, s2) {
    const t = s2.t, k = s2.kon || 0;
    c.save();
    c.lineJoin = c.lineCap = "round";
    const hirka = desen(c, "dede-hirka", 14, 14, (x, w, h) => {
      x.fillStyle = "#5b6950";
      x.fillRect(0, 0, w, h);
      x.fillStyle = "#48553e";
      x.fillRect(0, 0, 3, h);
      x.fillRect(7, 0, 3, h);
    });
    egri(c, [[-70, 40], [-20, 26], [18, 34], [38, 70], [44, 150], [-70, 160]]);
    boya(c, hirka, 2.8);
    egri(c, [[-16, 26], [16, 30], [4, 76]], true, 0.3);
    boya(c, "#f2eee3", 2.4);
    cizgi(c, [[0, 34], [1, 66]], "#863f3f", 7);
    const H = [84, 74 + Math.sin(t * 3) * 3], E2 = [44, 112];
    const kol = () => {
      c.beginPath();
      c.moveTo(16, 62);
      c.quadraticCurveTo(E2[0] - 4, E2[1] + 4, H[0] - 12, H[1] + 8);
    };
    kol();
    c.strokeStyle = INK;
    c.lineWidth = 33;
    c.stroke();
    c.strokeStyle = hirka;
    c.lineWidth = 28;
    c.stroke();
    if (s2.esya === "soda") sodaCiz(c, H[0] + 10, H[1] - 8, 0.12);
    if (s2.esya === "tabak") {
      elips(c, H[0] + 24, H[1] - 8, 30, 9);
      boya(c, "#fbf9f4", 2.6);
      elips(c, H[0] + 24, H[1] - 9, 21, 5.6);
      c.strokeStyle = "#466997";
      c.lineWidth = 1.8;
      c.stroke();
      for (const x of [-10, 3, 14]) {
        elips(c, H[0] + 24 + x, H[1] - 15, 9, 6.5);
        boya(c, "#85573e", 2.2);
      }
    }
    egri(c, [[H[0] - 14, H[1] - 6], [H[0] - 2, H[1] - 11], [H[0] + 10, H[1] - 6], [H[0] + 12, H[1] + 4], [H[0] + 2, H[1] + 11], [H[0] - 12, H[1] + 10]]);
    boya(c, "#e1c1a8", 2.5);
    c.save();
    c.translate(-2, -10 + Math.sin(t * 2) * 1.2);
    c.rotate(0.1 + Math.sin(t * 1.4) * 0.03);
    egri(c, [[-34, -8], [-39, 0], [-37, 12], [-30, 12]]);
    boya(c, "#d7b197", 2.4);
    const f2 = [[0, -40], [28, -32], [38, -4], [34, 22], [16, 40], [-4, 42], [-26, 34], [-36, 10], [-32, -24]];
    egri(c, f2);
    boya(c, rgrad(c, 0, -5, 8, 58, "#e7cab0", "#d3ab91"), 2.8);
    egri(c, [[-37, -10], [-30, 4], [-35, 18], [-41, 8]]);
    boya(c, "#f1efea", 2);
    for (const i of [0, 1]) {
      const x = i ? 25 : 1;
      if (s2.yuz === "gul") cizgi(c, [[x - 7, -3], [x, -8], [x + 7, -3]], INK, 3);
      else {
        elips(c, x, -4, 8, 8.4);
        boya(c, "#fefcf8", 2.2);
        elips(c, x + (s2.yuz === "tuh" ? -3 : 3), -3, 4.2);
        c.fillStyle = "#281a16";
        c.fill();
        elips(c, x + 2, -5, 1.4);
        c.fillStyle = "#fff";
        c.fill();
      }
      c.beginPath();
      c.arc(x, -4, 13, 0, TAU);
      c.strokeStyle = INK;
      c.lineWidth = 4.4;
      c.stroke();
      c.strokeStyle = "#5b5b62";
      c.lineWidth = 2;
      c.stroke();
      egri(c, [[x - 11, -21], [x, -26 - (i && s2.yuz === "sinsi" ? 6 : 0)], [x + 12, -20], [x, -18]]);
      boya(c, "#f1efea", 1.9);
    }
    egri(c, [[10, -2], [22, 6], [24, 14], [12, 16], [5, 12]]);
    boya(c, "#dab399", 2.4);
    if (k > 0.05) {
      elips(c, 13, 29, 8, 3 + k * 8);
      boya(c, "#692c32", 2.3);
    }
    egri(c, [[13, 14], [26, 15], [42, 24], [34, 27], [22, 25], [13, 21], [3, 25], [-10, 28], [-18, 25], [-2, 15]]);
    boya(c, "#faf8f3", 2.4);
    egri(c, [[-38, -24], [-30, -46], [0, -54], [30, -46], [40, -26], [0, -32]]);
    boya(c, desen(c, "kasket", 12, 12, (x, w, h) => {
      x.fillStyle = "#736657";
      x.fillRect(0, 0, w, h);
      x.fillStyle = "#605446";
      x.fillRect(0, 0, 6, 6);
      x.fillRect(6, 6, 6, 6);
    }), 2.8);
    egri(c, [[8, -33], [38, -30], [56, -22], [42, -20], [12, -25]]);
    boya(c, "#54493c", 2.6);
    c.restore();
    c.restore();
  }
  function sodaCiz(c, x, y, r = 0, k = 1) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(k, k);
    egri(c, [[-6, -46], [6, -46], [6, -32], [14, -18], [14, 14], [-14, 14], [-14, -18], [-6, -32]], true, 0.28);
    boya(c, grad(c, -46, 14, "#8cc3a8", "#4f9577"), 2.6);
    kutu(c, -14, -13, 28, 17, 1);
    boya(c, "#fdfcf6", 2);
    c.fillStyle = "#32765b";
    c.font = '700 8.5px "Baloo 2"';
    c.textAlign = "center";
    c.fillText("SODA", 0, -1.5);
    c.fillStyle = "rgba(255,255,255,.55)";
    kutu(c, -10, -26, 4, 11, 2);
    c.fill();
    kutu(c, -7.5, -52, 15, 8, 2);
    boya(c, "#d0ad62", 2.2);
    c.restore();
  }
  function komsuCiz(c, s2) {
    const t = s2.t, k = s2.kon || 0;
    c.save();
    c.lineJoin = c.lineCap = "round";
    c.rotate(Math.sin(t * 1.7) * 0.02);
    egri(c, [[-52, 78], [-40, 34], [-14, 26], [14, 26], [40, 34], [52, 78]]);
    boya(c, desen(c, "komsu", 22, 22, (x, w, h) => {
      x.fillStyle = "#438a86";
      x.fillRect(0, 0, w, h);
      cicek(x, 6, 6, 5, "#e7cc82", "#d26d7c");
      cicek(x, 17, 17, 5, "#fff", "#d26d7c");
    }), 2.6);
    egri(c, [[-10, 14], [10, 14], [12, 32], [-12, 32]]);
    boya(c, "#cda58b", 2.2);
    egri(c, [[0, -44], [30, -36], [40, -6], [34, 20], [-34, 20], [-40, -6], [-30, -36]]);
    boya(c, "#9a5245", 2.6);
    egri(c, [[0, -26], [22, -20], [28, 0], [20, 22], [0, 28], [-20, 22], [-28, 0], [-22, -20]]);
    boya(c, "#e3c2a8", 2.5);
    for (const [x, y, r] of [[-28, -26, -0.7], [0, -38, 0], [28, -26, 0.7], [-37, 0, -1.4], [37, 0, 1.4]]) {
      c.save();
      c.translate(x, y);
      c.rotate(r);
      kutu(c, -13, -8, 26, 16, 7);
      boya(c, "#dd91a9", 2.3);
      for (const i of [-5, 0, 5]) cizgi(c, [[i, -7], [i, 7]], "rgba(59,26,28,.35)", 1.6);
      c.restore();
    }
    for (const i of [-1, 1]) {
      elips(c, i * 11, -2, 7.6, 8.2);
      boya(c, "#fefcf8", 2.1);
      elips(c, i * 11 + (s2.gozx || 0) * 3, 1 + (s2.gozy || 0) * 3, 3.9);
      c.fillStyle = "#281a16";
      c.fill();
      c.fillStyle = "#63a79c";
      c.fillRect(i * 11 - 8, -11, 16, 5);
      cizgi(c, [[i * 11 - 8, -6], [i * 11 + 8, -6]], INK, 2.2);
      cizgi(c, [[i * 5, -16], [i * 12, -20], [i * 19, -16]], "#6b382e", 3);
      c.globalAlpha = 0.5;
      elips(c, i * 17, 10, 7, 5);
      c.fillStyle = "#db8383";
      c.fill();
      c.globalAlpha = 1;
    }
    cizgi(c, [[-3, 7], [0, 9], [4, 6]], INK, 2.2);
    if (k > 0.05) {
      elips(c, 0, 17, 7, 2.6 + k * 6);
      boya(c, "#692c32", 3, "#bb5565");
    } else {
      egri(c, [[-8, 15], [0, 14], [8, 15], [0, 20]]);
      boya(c, "#bb5565", 1.8);
    }
    c.save();
    c.translate(6, 70);
    elips(c, 0, 0, 40, 9);
    boya(c, "#cbd2d6", 2.6);
    for (const x of [-22, -8, 6, 20]) {
      kutu(c, x - 6, -12, 13, 11, 2);
      boya(c, "#cda96d", 2.1);
    }
    c.restore();
    c.restore();
  }

  // src/yemekciz.js
  var YER = {
    2: [[-22, 0], [22, 2]],
    3: [[-28, 4], [4, -14], [28, 8]],
    4: [[-30, -8], [16, -15], [-14, 12], [30, 7]],
    5: [[-34, -6], [0, -17], [34, -6], [-18, 12], [18, 12]]
  };
  var buhar = /* @__PURE__ */ new Set(["corba", "tava"]);
  function parlak(c, x, y, rx, ry, r = 0, a = 0.5) {
    c.fillStyle = `rgba(255,255,255,${a})`;
    elips(c, x, y, rx, ry, r);
    c.fill();
  }
  var TEK = {
    rulo(c, R, i) {
      c.rotate([-0.3, 0.15, 0.4, -0.1, 0.25][i % 5]);
      kutu(c, -20, -9, 40, 19, 9);
      boya(c, grad(c, -9, 10, R[1], R[0], R[2]), 2.4);
      for (const x of [-11, -2, 8]) cizgi(c, [[x, -8], [x + 4, 0], [x + 1, 9]], R[2] + "aa", 1.6);
      elips(c, 19, 0.5, 4.6, 8.6);
      boya(c, R[0], 2.2);
      elips(c, 19, 0.5, 2, 4.6);
      c.fillStyle = "#e9dfc3";
      c.fill();
      parlak(c, -6, -5, 9, 1.9);
    },
    dolma(c, R, i) {
      egri(c, [[-17, -8], [0, -12], [17, -8], [18, 10], [8, 19], [-8, 19], [-18, 10]]);
      boya(c, rgrad(c, -6, 0, 3, 28, R[1], R[0], R[2]), 2.5);
      cizgi(c, [[-7, -8], [-8, 16]], R[2] + "99", 1.8);
      cizgi(c, [[7, -8], [8, 16]], R[2] + "99", 1.8);
      elips(c, 0, -9, 16.5, 6);
      boya(c, "#e7d8b6", 2.4);
      for (const [x, y] of [[-8, -10], [0, -8], [7, -11], [-2, -12], [9, -7]]) {
        elips(c, x, y, 2.1, 1.3);
        c.fillStyle = "#b46043";
        c.fill();
      }
      elips(c, 0, -15, 9, 5);
      boya(c, "#c55b4d", 2.1);
    },
    kofte(c, R, i, Y) {
      c.rotate([0.2, -0.25, 0.1, -0.1][i % 4]);
      egri(c, [[-19, 0], [-12, -10], [6, -11], [19, -3], [17, 8], [0, 12], [-15, 9]]);
      boya(c, rgrad(c, -4, -5, 3, 27, R[1], R[0], R[2]), 2.4);
      if (Y.pudra) {
        egri(c, [[-13, -5], [-4, -10], [9, -9], [14, -3], [2, -2]]);
        c.fillStyle = "#fff";
        c.fill();
        elips(c, 1, -6, 2);
        c.fillStyle = "#765033";
        c.fill();
      } else {
        for (const [x, y] of [[-8, 0], [3, 4], [9, -3]]) {
          elips(c, x, y, 1.5);
          c.fillStyle = R[2];
          c.fill();
        }
        cizgi(c, [[-10, 5], [2, 8]], R[2] + "88", 2);
        parlak(c, -4, -6, 6, 2, -0.1, 0.35);
      }
    },
    but(c, R, i) {
      c.rotate([-0.5, 0.1, 0.55][i % 3]);
      cizgi(c, [[0, 12], [0, 28]], INK, 10);
      cizgi(c, [[0, 12], [0, 28]], "#f7f1e3", 5.4);
      for (const x of [-3.6, 3.6]) {
        elips(c, x, 29, 4.4);
        boya(c, "#f7f1e3", 2);
      }
      egri(c, [[0, -20], [15, -12], [17, 4], [7, 17], [-7, 17], [-17, 4], [-15, -12]]);
      boya(c, rgrad(c, -5, -8, 3, 30, R[1], R[0], R[2]), 2.5);
      parlak(c, -6, -9, 4, 6, 0.5, 0.45);
      cizgi(c, [[4, -6], [9, 2]], R[2] + "99", 2);
    },
    dilim(c, R, i, Y) {
      c.rotate([-0.08, 0.06, 0.1, -0.05][i % 4]);
      egri(c, [[-18, -4], [0, -13], [18, -4], [0, 6]], true, 0.1);
      boya(c, R[1], 2.3);
      c.beginPath();
      c.moveTo(-18, -4);
      c.lineTo(0, 6);
      c.lineTo(0, 17);
      c.lineTo(-18, 7);
      c.closePath();
      boya(c, R[0], 2.3);
      c.beginPath();
      c.moveTo(18, -4);
      c.lineTo(0, 6);
      c.lineTo(0, 17);
      c.lineTo(18, 7);
      c.closePath();
      boya(c, R[2], 2.3);
      cizgi(c, [[-17, 1.5], [0, 11.5], [17, 1.5]], "rgba(255,245,220,.6)", 2);
      if (Y.ustu) {
        elips(c, 0, -4.5, 5, 2.8);
        boya(c, Y.ustu, 1.7);
      } else for (const [x, y] of [[-6, -4], [4, -7], [6, -2]]) {
        elips(c, x, y, 1.8, 1.1);
        c.fillStyle = "#faf4e1";
        c.fill();
      }
    },
    baklava(c, R, i) {
      TEK.dilim(c, R, i, { ustu: 0 });
      elips(c, 0, -5, 6.5, 3.2);
      c.fillStyle = "#81a14c";
      c.fill();
      for (const [x, y] of [[-3, -6], [2, -4], [4, -6]]) {
        elips(c, x, y, 1.6, 1);
        c.fillStyle = "#53752c";
        c.fill();
      }
      parlak(c, -9, -5, 4, 1.4, -0.5, 0.8);
    },
    ucgen(c, R, i, Y) {
      c.rotate([-0.3, 0.25, 0.1, -0.15][i % 4]);
      if (Y.kek || Y.kisli) {
        c.beginPath();
        c.moveTo(-19, 4);
        c.lineTo(17, 12);
        c.lineTo(17, 22);
        c.lineTo(-19, 14);
        c.closePath();
        boya(c, Y.kek ? "#f9f0d8" : R[2], 2.3);
        if (Y.kek) cizgi(c, [[-18, 13], [16, 21]], R[2], 3.4);
        egri(c, [[-19, 4], [17, 12], [6, -15]], true, 0.12);
        boya(c, Y.kek ? R[1] : R[1], 2.4);
        if (Y.kek) {
          elips(c, 2, -2, 5);
          boya(c, "#9d283e", 2);
          parlak(c, 0, -4, 1.6, 1.6, 0, 0.8);
        } else for (const [x, y] of [[-4, 1], [5, 3], [4, -5]]) {
          elips(c, x, y, 3, 1.8, 0.4);
          c.fillStyle = "#84a65e";
          c.fill();
        }
        return;
      }
      egri(c, [[-21, 9], [20, 11], [2, -17]], true, 0.14);
      boya(c, grad(c, -17, 11, R[1], R[0]), 2.4);
      for (const [x, y] of [[-6, 4], [6, 5], [1, -5], [10, 7]]) {
        elips(c, x, y, 3, 1.9);
        c.fillStyle = R[2] + "bb";
        c.fill();
      }
      cizgi(c, [[-18, 11], [19, 13]], "#618851", 2.4);
    },
    top(c, R, i, Y) {
      elips(c, 0, 0, 15.5, 13);
      boya(c, rgrad(c, -5, -5, 2, 21, R[1], R[0], R[2]), 2.4);
      parlak(c, -5, -6, 4.2, 2.6, -0.4, Y.serbet ? 0.85 : 0.5);
      if (Y.susam) for (const [x, y] of [[-3, -5], [4, -6], [1, -1], [7, -2], [-7, -1]]) {
        elips(c, x, y, 1.7, 1, x);
        c.fillStyle = "#36251a";
        c.fill();
      }
      if (Y.catlak) {
        cizgi(c, [[-7, -4], [0, 2], [7, -3]], "#e8d3a6", 3.4);
      }
      if (Y.kat) {
        cizgi(c, [[-10, 3], [0, -6], [9, 1], [2, 5]], R[2], 2);
      }
    },
    lokum(c, R, i) {
      const r = [["#e39bac", "#f7cbd4", "#b77184"], ["#a0c485", "#cde2b6", "#759b59"], ["#dfbd70", "#f3dfac", "#b48e3e"]][i % 3];
      c.scale(0.82, 0.82);
      TEK.dilim(c, r, i, { ustu: "#fff" });
      for (const [x, y] of [[-10, 4], [8, 6], [-3, -8], [10, -5]]) {
        elips(c, x, y, 1.5);
        c.fillStyle = "rgba(255,255,255,.9)";
        c.fill();
      }
    },
    karpuz(c, R, i) {
      c.rotate([-0.4, 0.3, -0.1, 0.2][i % 4]);
      c.beginPath();
      c.moveTo(-19, 8);
      c.quadraticCurveTo(0, 21, 19, 8);
      c.lineTo(1, -20);
      c.closePath();
      boya(c, R[0], 2.4);
      c.beginPath();
      c.moveTo(-19, 8);
      c.quadraticCurveTo(0, 21, 19, 8);
      c.lineTo(17, 3);
      c.quadraticCurveTo(0, 14, -16, 3);
      c.closePath();
      boya(c, R[2], 2.2);
      cizgi(c, [[-15, 2], [0, 10], [15, 2]], "#ebf2d5", 2.6);
      for (const [x, y] of [[-4, 0], [5, 1], [1, -8]]) {
        elips(c, x, y, 1.5, 2.6);
        c.fillStyle = "#271315";
        c.fill();
      }
    },
    balik(c, R, i) {
      c.rotate([-0.25, 0.1, 0.3, -0.1, 0.2][i % 5]);
      egri(c, [[15, 0], [27, -8], [25, 0], [27, 8]], true, 0.3);
      boya(c, R[2], 2.1);
      egri(c, [[-22, 0], [-8, -8], [10, -5], [18, 0], [10, 5], [-8, 8]]);
      boya(c, grad(c, -8, 8, R[2], "#d1d8dc", R[0]), 2.3);
      for (const [x, y] of [[-6, 3], [2, 4], [8, 2], [-1, -1]]) {
        elips(c, x, y, 2.2, 1.4);
        c.fillStyle = R[1];
        c.fill();
      }
      elips(c, -15, -1.5, 2.6);
      boya(c, "#fff", 1.4);
      elips(c, -15, -1.5, 1);
      c.fillStyle = INK;
      c.fill();
    },
    enginar(c, R, i) {
      egri(c, [[-20, -2], [-14, 12], [0, 17], [14, 12], [20, -2]], true, 0.4);
      boya(c, R[0], 2.4);
      elips(c, 0, -2, 20, 8);
      boya(c, R[1], 2.4);
      for (const [x, y, k] of [[-8, -4, "#d99150"], [2, -6, "#67944a"], [8, -2, "#d99150"], [-2, -1, "#67944a"], [4, 1, "#ede2c0"]]) {
        elips(c, x, y, 3);
        boya(c, k, 1.3);
      }
      cizgi(c, [[4, -8], [8, -16]], "#577b46", 2);
      cizgi(c, [[6, -12], [11, -13]], "#577b46", 1.8);
    },
    cicek(c, R, i) {
      c.rotate([-0.4, 0.2, 0.5, -0.1][i % 4]);
      egri(c, [[-18, 4], [-8, -9], [8, -10], [18, -3], [12, 9], [-6, 11]]);
      boya(c, rgrad(c, -4, -4, 3, 26, R[1], R[0], "#ba8333"), 2.4);
      for (const y of [-3, 2, 6]) cizgi(c, [[-13, y], [2, y - 2], [14, y - 3]], "#ba833399", 1.5);
      egri(c, [[-18, 4], [-26, 0], [-25, 9], [-15, 9]]);
      boya(c, R[2], 2);
    },
    lahmacun(c, R, i) {
      c.rotate([-0.2, 0.2, 0.1, -0.1][i % 4]);
      kutu(c, -21, -8, 42, 17, 8);
      boya(c, grad(c, -8, 9, "#ecdbb6", R[2]), 2.4);
      elips(c, 20, 0.5, 5, 8);
      boya(c, R[0], 2.2);
      elips(c, 20, 0.5, 2, 4);
      c.fillStyle = "#618851";
      c.fill();
      for (const [x, y] of [[-12, -3], [-2, 2], [7, -4]]) {
        elips(c, x, y, 3.2, 2);
        c.fillStyle = "#ab774288";
        c.fill();
      }
      cizgi(c, [[14, -7], [22, -12]], "#588643", 2.6);
    },
    sis(c, R, i) {
      c.rotate([-0.12, 0.08, 0.14, -0.06][i % 4]);
      cizgi(c, [[-33, 0], [33, 0]], INK, 5.4);
      cizgi(c, [[-33, 0], [33, 0]], "#e0e6e9", 2.6);
      egri(c, [[-22, -7], [-12, -10], [-2, -7], [8, -10], [20, -7], [22, 7], [10, 9], [0, 7], [-12, 9], [-22, 7]]);
      boya(c, grad(c, -10, 9, R[1], R[0], R[2]), 2.4);
      for (const x of [-13, -3, 7, 15]) cizgi(c, [[x, -6], [x + 3, 6]], R[2] + "cc", 2.4);
      parlak(c, -8, -5, 6, 1.6, 0, 0.35);
    },
    icli(c, R, i) {
      c.rotate([-0.5, 0.3, 0.6, -0.2][i % 4]);
      egri(c, [[-23, 0], [-9, -10], [9, -10], [23, 0], [9, 10], [-9, 10]]);
      boya(c, rgrad(c, -5, -5, 2, 26, R[1], R[0], R[2]), 2.4);
      parlak(c, -5, -5, 7, 2, -0.1, 0.4);
      for (const [x, y] of [[2, 3], [9, 0], [-9, 3]]) {
        elips(c, x, y, 1.4);
        c.fillStyle = R[2];
        c.fill();
      }
    },
    tost(c, R, i) {
      c.rotate([-0.15, 0.1, 0.2][i % 3]);
      kutu(c, -19, -9, 38, 22, 6);
      boya(c, R[2], 2.4);
      egri(c, [[-16, -8], [0, -12], [16, -8], [17, 5], [0, 8], [-17, 5]]);
      boya(c, R[0], 2.3);
      for (const x of [-8, 0, 8]) cizgi(c, [[x, -8], [x + 4, 4]], R[1], 3);
      elips(c, 0, -2, 7, 5);
      boya(c, "#fefcf7", 1.8);
      elips(c, 0, -2, 3);
      c.fillStyle = "#deb04f";
      c.fill();
    },
    somon(c, R, i) {
      c.rotate([-0.15, 0.2, 0.05][i % 3]);
      egri(c, [[-21, 2], [-10, -11], [13, -11], [22, -2], [16, 11], [-12, 12]]);
      boya(c, R[0], 2.4);
      for (const k of [-10, -2, 6, 13]) cizgi(c, [[k, -8], [k - 4, 1], [k + 1, 9]], R[1], 2.4);
      elips(c, 6, -9, 8, 4);
      boya(c, "#ead673", 1.9);
      cizgi(c, [[-13, -4], [-6, -8]], "#588643", 2.4);
    },
    makaron(c, R, i) {
      const r = [["#e9b0c1", "#f9d9e1", "#c18295"], ["#afd0b6", "#dbeede", "#76a180"], ["#c7b7df", "#e7def3", "#917faf"]][i % 3];
      egri(c, [[-15, 2], [-14, 11], [0, 15], [14, 11], [15, 2]], true, 0.4);
      boya(c, r[0], 2.3);
      kutu(c, -14, 0, 28, 6, 3);
      boya(c, "#fcf5e9", 2);
      egri(c, [[-15.5, 1], [-12, -11], [0, -14], [12, -11], [15.5, 1], [0, 5]], true, 0.5);
      boya(c, rgrad(c, -4, -7, 2, 22, r[1], r[0]), 2.3);
      parlak(c, -5, -8, 5, 2.4, -0.3, 0.7);
    }
  };
  function kase(c, Y, R, oran, t, tava) {
    if (tava) {
      for (const i of [-1, 1]) {
        c.save();
        c.translate(i * 62, -2);
        elips(c, 0, 0, 11, 7);
        c.strokeStyle = INK;
        c.lineWidth = 8;
        c.stroke();
        c.strokeStyle = "#b98154";
        c.lineWidth = 3.6;
        c.stroke();
        c.restore();
      }
      egri(c, [[-58, -8], [-48, 18], [0, 27], [48, 18], [58, -8]], true, 0.4);
      boya(c, grad(c, -8, 27, "#d39b6a", "#9e6336"), 2.8);
      elips(c, 0, -7, 58, 21);
      boya(c, "#b98154", 2.8);
      elips(c, 0, -6, 51, 17);
      boya(c, "#754826", 2);
    } else {
      egri(c, [[-52, -12], [-42, 16], [-18, 27], [18, 27], [42, 16], [52, -12]], true, 0.4);
      boya(c, grad(c, -12, 27, "#ffffff", "#dadfe2"), 2.8);
      cizgi(c, [[-48, 0], [-39, 13], [0, 20], [39, 13], [48, 0]], "#406697", 3);
      elips(c, 0, -11, 52, 19);
      boya(c, "#ffffff", 2.8);
      elips(c, 0, -10, 45, 15);
      boya(c, "#e5e8e9", 1.8);
    }
    if (oran <= 0) return;
    const rx = tava ? 51 : 45, ry = tava ? 17 : 15, k = lerp(0.62, 1, oran), y = tava ? -6 : -10, dy = (1 - oran) * 5;
    c.save();
    elips(c, 0, y, rx - 1, ry - 1);
    c.clip();
    elips(c, 0, y + dy, rx * k, ry * k);
    boya(c, rgrad(c, -8, y - 4, 4, rx, R[1], R[0]), 1.8, R[2]);
    const g = rast(7);
    if (Y.c === "tava") {
      for (let i = 0; i < 16; i++) {
        const a = g() * TAU, q = Math.sqrt(g()) * 0.8 * k;
        const x = Math.cos(a) * rx * q, yy = y + dy + Math.sin(a) * ry * q;
        if (Y.fistik) {
          elips(c, x, yy, 3, 1.8, a);
          c.fillStyle = i % 3 ? "#729444" : "#ebd3a6";
          c.fill();
        } else {
          elips(c, x, yy, 4.6 + g() * 5, 2.4 + g() * 2.2, a);
          c.fillStyle = i % 3 ? R[1] : "#588643";
          c.fill();
        }
      }
      parlak(c, -18, y + dy - 6, 12, 2.6, -0.1, 0.5);
    } else {
      if (Y.tane) for (let i = 0; i < 15; i++) {
        const a = g() * TAU, q = Math.sqrt(g()) * 0.82 * k;
        elips(c, Math.cos(a) * rx * q, y + dy + Math.sin(a) * ry * q, 5, 3, a);
        boya(c, Y.tane, 1.3, R[2]);
      }
      if (Y.sos) {
        cizgi(c, [[-28 * k, y + dy - 2], [-10, y + dy + 5], [8, y + dy - 5], [28 * k, y + dy + 2]], Y.sos, 5);
        for (const [x, q] of [[-14, -4], [12, 4], [2, 0]]) {
          elips(c, x, y + dy + q, 1.7);
          c.fillStyle = "#497842";
          c.fill();
        }
      } else if (Y.yanik) {
        for (const [x, q, r] of [[-14, -3, 12], [12, 2, 10], [2, -5, 7]]) {
          elips(c, x, y + dy + q, r, r * 0.42);
          c.fillStyle = "rgba(122,62,20,.75)";
          c.fill();
        }
      } else {
        cizgi(c, [[-16, y + dy + 1], [-4, y + dy - 5], [8, y + dy + 1], [18, y + dy - 3]], "#ba4b37", 2.6);
        elips(c, -20, y + dy - 4, 3, 1.6);
        c.fillStyle = "#588643";
        c.fill();
        elips(c, 20, y + dy + 4, 3, 1.6);
        c.fill();
      }
    }
    c.restore();
  }
  var kaseli = (Y) => Y.c === "corba" || Y.c === "tava";
  function yemekCiz(c, id, kalan, t = 0, k = 1) {
    const Y = YEMEK[id];
    if (!Y) return;
    const R = Y.renk;
    c.save();
    c.scale(k, k);
    c.lineJoin = c.lineCap = "round";
    if (kaseli(Y)) kase(c, Y, R, kalan / Y.n, t, Y.c === "tava");
    else if (kalan <= 0) {
      const g = rast(3);
      for (let i = 0; i < 7; i++) {
        elips(c, (g() - 0.5) * 70, (g() - 0.5) * 26, 1.6 + g() * 1.6, 1.2);
        c.fillStyle = R[2];
        c.fill();
      }
    } else if (Y.c === "tepe") {
      const o = kalan / Y.n, w = 46 * lerp(0.55, 1, o), h = 40 * lerp(0.4, 1, o);
      egri(c, [[-w, 8], [-w * 0.72, -h * 0.5], [-w * 0.25, -h], [w * 0.25, -h], [w * 0.72, -h * 0.5], [w, 8], [0, 18]]);
      boya(c, rgrad(c, -10, -h * 0.7, 4, w * 1.5, R[1], R[0], R[2]), 2.6);
      const g = rast(5);
      for (let i = 0; i < 26 * o + 6; i++) {
        const u2 = g() * 2 - 1, v = g();
        const x = u2 * w * 0.85 * (1 - v * 0.62), y = 10 - v * h * 0.98;
        elips(c, x, y, 3.4, 1.7, g() * 3);
        c.fillStyle = i % 4 ? R[2] + "99" : Y.tane;
        c.fill();
      }
    } else if (Y.c === "halka") {
      const a1 = kalan / Y.n * TAU, cz = (r, l) => {
        c.beginPath();
        c.ellipse(0, 0, 32, 17, 0, 0.3, 0.3 + a1);
        c.strokeStyle = r;
        c.lineWidth = l;
        c.stroke();
      };
      cz(INK, 21);
      cz(R[0], 16);
      c.save();
      c.translate(-1, -2.5);
      cz(R[1], 5);
      c.restore();
      const g = rast(9);
      for (let i = 0; i < 40; i++) {
        const a = 0.3 + g() * a1, r = (g() - 0.5) * 11;
        elips(c, Math.cos(a) * (32 + r), Math.sin(a) * (17 + r * 0.6) - 1, 2, 1.2, a);
        c.fillStyle = "#f4e7c9";
        c.fill();
      }
    } else {
      const P3 = YER[Y.n] || YER[4];
      P3.map((p, i) => [p, i]).filter((x) => x[1] < kalan).sort((a, b) => a[0][1] - b[0][1]).forEach(([p, i]) => {
        c.save();
        c.translate(p[0], p[1]);
        (TEK[Y.c] || TEK.kofte)(c, R, i, Y);
        c.restore();
      });
    }
    if (kalan > 0 && buhar.has(Y.c) && !Y.tatli) for (let i = 0; i < 3; i++) {
      const f2 = (t * 0.5 + i / 3) % 1, x = (i - 1) * 20 + Math.sin(t * 2 + i * 2) * 5;
      c.globalAlpha = Math.sin(f2 * Math.PI) * 0.5;
      cizgi(c, [[x, -24 - f2 * 34], [x + 6, -34 - f2 * 34], [x, -44 - f2 * 34]], "#fff", 4.6);
    }
    c.restore();
  }
  function tabakCiz(c, id) {
    elips(c, 0, 10, 104, 45);
    c.fillStyle = "rgba(60,15,25,.24)";
    c.fill();
    elips(c, 0, 0, 100, 44);
    boya(c, grad(c, -44, 44, "#ffffff", "#eaeeef"), 3);
    elips(c, 0, 0, 97, 41.5);
    c.strokeStyle = "#305485";
    c.lineWidth = 4.4;
    c.stroke();
    elips(c, 0, 1, 70, 28);
    c.fillStyle = "rgba(40,60,80,.09)";
    c.fill();
    elips(c, 0, 3, 69, 27);
    c.fillStyle = "#fdfefe";
    c.fill();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU + 0.3;
      cicek(c, Math.cos(a) * 84, Math.sin(a) * 34.8, 4.6, "#c55161", "#e0be5f");
    }
  }
  function parcaCiz(c, id, i = 0, k = 1) {
    const Y = YEMEK[id];
    if (!Y) return;
    const R = Y.renk;
    c.save();
    c.scale(k, k);
    c.lineJoin = c.lineCap = "round";
    if (TEK[Y.c]) TEK[Y.c](c, R, i, Y);
    else if (Y.c === "halka") {
      c.beginPath();
      c.arc(0, 8, 20, -2.4, -0.7);
      c.strokeStyle = INK;
      c.lineWidth = 19;
      c.stroke();
      c.strokeStyle = R[0];
      c.lineWidth = 14;
      c.stroke();
      c.strokeStyle = R[1];
      c.lineWidth = 4;
      c.stroke();
    } else {
      egri(c, [[-15, 2], [-8, -9], [6, -10], [15, 0], [8, 8], [-8, 9]]);
      boya(c, rgrad(c, -4, -4, 2, 22, R[1], R[0]), 2.3);
      if (Y.tane) for (const [x, y] of [[-5, -2], [4, 1], [1, -6]]) {
        elips(c, x, y, 3.2, 2);
        boya(c, Y.tane, 1, R[2]);
      }
    }
    c.restore();
  }

  // src/sahne.js
  var dolapK = (c, x, y, w, h, a, b, kulp) => {
    kutu(c, x, y, w, h, 3);
    boya(c, a, 2.4);
    kutu(c, x + 7, y + 7, w - 14, h - 14, 3);
    c.strokeStyle = b;
    c.lineWidth = 3;
    c.stroke();
    elips(c, x + w / 2, y + 15, 4);
    boya(c, kulp, 1.8);
  };
  var MUTFAK = {
    fatma: {
      sis: "#cfdfd6",
      duvar: (c) => desen(c, "d-fatma", 54, 54, (x, w, h) => {
        x.fillStyle = "#abc7bc";
        x.fillRect(0, 0, w, h);
        for (const [a, b] of [[14, 14], [41, 41]]) {
          x.fillStyle = "#c3d8cf";
          x.beginPath();
          x.arc(a, b, 11, 0, TAU);
          x.fill();
          cicek(x, a, b, 8, "#f2f4ec", "#ccab7a", 6);
        }
        yaprak(x, 34, 16, 9, -0.6, "#8eaea2");
        yaprak(x, 7, 43, 9, -0.6, "#8eaea2");
      }),
      fayans: (c) => desen(c, "f-fatma", 40, 40, (x, w, h) => {
        x.fillStyle = "#f5f1e8";
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#c59972";
        for (let i = 0; i < 4; i++) {
          const a = i / 4 * TAU + 0.785;
          x.beginPath();
          x.ellipse(20 + Math.cos(a) * 8, 20 + Math.sin(a) * 8, 7, 4, a, 0, TAU);
          x.fill();
        }
        x.fillStyle = "#815b41";
        x.beginPath();
        x.arc(20, 20, 3.4, 0, TAU);
        x.fill();
        x.strokeStyle = "#cdc6b3";
        x.lineWidth = 2;
        x.strokeRect(0, 0, w, h);
      }),
      tezgah: ["#e0d9cb", "#baaf9a"],
      dolap: ["#f1ece2", "#9ab9ad", "#b96d77"],
      cerceve: "#fbf9f4",
      manzara: "bozkir",
      raf: "#b49979"
    },
    hatce: {
      sis: "#d3bfa6",
      duvar: (c) => desen(c, "d-hatce", 90, 34, (x, w, h) => {
        x.fillStyle = "#a7876b";
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#9c7858";
        x.fillRect(0, 0, w, 3);
        x.strokeStyle = "#906d4f";
        x.lineWidth = 1.5;
        for (const [a, b, l] of [[8, 11, 30], [50, 17, 34], [20, 25, 44]]) {
          x.beginPath();
          x.moveTo(a, b);
          x.quadraticCurveTo(a + l / 2, b + 4, a + l, b);
          x.stroke();
        }
        x.beginPath();
        x.ellipse(70, 9, 6, 2.6, 0, 0, TAU);
        x.stroke();
      }),
      fayans: (c) => desen(c, "f-hatce", 32, 32, (x, w, h) => {
        x.fillStyle = "#e9ece5";
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#5b7f6b";
        x.fillRect(0, 0, 16, 16);
        x.fillRect(16, 16, 16, 16);
        x.fillStyle = "#6f937f";
        x.fillRect(3, 3, 10, 10);
        x.fillRect(19, 19, 10, 10);
      }),
      tezgah: ["#6c533f", "#3f2f22"],
      dolap: ["#3d5c4d", "#86a391", "#cbb278"],
      cerceve: "#e9e3d5",
      manzara: "yayla",
      raf: "#765942"
    },
    nazife: {
      sis: "#ebe8df",
      duvar: (c) => desen(c, "d-nazife", 80, 80, (x, w, h) => {
        x.fillStyle = "#f4f3ee";
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#e7e5de";
        for (const [a, b, r] of [[16, 20, 12], [58, 14, 9], [40, 56, 14], [70, 66, 8]]) {
          x.beginPath();
          x.ellipse(a, b, r, r * 0.5, 0.4, 0, TAU);
          x.fill();
        }
      }),
      fayans: (c) => desen(c, "f-nazife", 36, 36, (x, w, h) => {
        x.fillStyle = "#ffffff";
        x.fillRect(0, 0, w, h);
        x.strokeStyle = "#557a9b";
        x.lineWidth = 2.6;
        for (const [a, b] of [[0, 0], [36, 0], [0, 36], [36, 36]]) {
          x.beginPath();
          x.arc(a, b, 13, 0, TAU);
          x.stroke();
        }
        cicek(x, 18, 18, 6, "#88a5bd", "#dbc68e", 4, 0.785);
      }),
      tezgah: ["#e2e0d9", "#b9b5aa"],
      dolap: ["#6789a7", "#aec5d4", "#fff"],
      cerceve: "#557a9b",
      manzara: "deniz",
      raf: "#557a9b"
    },
    zekiye: {
      sis: "#e4d5bb",
      duvar: (c) => desen(c, "d-zekiye", 96, 60, (x, w, h) => {
        x.fillStyle = "#b69f81";
        x.fillRect(0, 0, w, h);
        const t = ["#d4be9e", "#c8b08f", "#d9c6a9", "#cdb797"];
        [[0, 0, 58, 30, 0], [58, 0, 38, 30, 1], [-20, 30, 50, 30, 2], [30, 30, 46, 30, 3], [76, 30, 50, 30, 2]].forEach(([a, b, u2, v, k]) => {
          x.fillStyle = t[k];
          x.beginPath();
          x.roundRect(a + 1.5, b + 1.5, u2 - 3, v - 3, 4);
          x.fill();
        });
      }),
      fayans: (c) => desen(c, "f-zekiye", 40, 40, (x, w, h) => {
        x.fillStyle = "#763e4f";
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#cbb278";
        x.beginPath();
        for (let i = 0; i < 16; i++) {
          const r = i % 2 ? 8 : 15, a = i / 16 * TAU;
          x.lineTo(20 + Math.cos(a) * r, 20 + Math.sin(a) * r);
        }
        x.fill();
        x.fillStyle = "#f3ecdb";
        x.beginPath();
        x.arc(20, 20, 5, 0, TAU);
        x.fill();
        x.strokeStyle = "#49232f";
        x.lineWidth = 2;
        x.strokeRect(0, 0, w, h);
      }),
      tezgah: ["#c4b098", "#917b61"],
      dolap: ["#845344", "#bf9b7d", "#cbb278"],
      cerceve: "#6a4b38",
      manzara: "kale",
      raf: "#6a4b38",
      bakir: 1
    },
    nevin: {
      sis: "#e0d8e1",
      duvar: (c) => desen(c, "d-nevin", 60, 60, (x, w, h) => {
        x.fillStyle = "#d4c9d6";
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#e0d7e1";
        x.fillRect(0, 0, 14, h);
        x.fillRect(30, 0, 14, h);
        x.fillStyle = "#c3b5c6";
        x.fillRect(14, 0, 1.6, h);
        x.fillRect(44, 0, 1.6, h);
      }),
      fayans: (c) => desen(c, "f-nevin", 56, 28, (x, w, h) => {
        x.fillStyle = "#d6d1d4";
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#faf9fa";
        for (const [a, b] of [[0, 0], [-28, 14], [28, 14]]) {
          x.beginPath();
          x.roundRect(a + 1, b + 1, 54, 12, 2);
          x.fill();
        }
        x.strokeStyle = "#e4dfe2";
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(8, 10);
        x.lineTo(24, 3);
        x.moveTo(36, 25);
        x.lineTo(50, 17);
        x.stroke();
      }),
      tezgah: ["#ffffff", "#ccc7ca"],
      dolap: ["#383d54", "#7c829d", "#c4b17c"],
      cerceve: "#fefdfb",
      manzara: "bogaz",
      raf: "#c4b17c"
    }
  };
  function manzaraCiz(c, tip, w, h, gece) {
    const m = tip, R = rast(11);
    const kr = (a, b) => gece ? b : a;
    const tepe = (p, r) => {
      egri(c, [[-10, h + 10], ...p, [w + 10, h + 10]], true, 0.4);
      c.fillStyle = r;
      c.fill();
    };
    if (m === "bozkir") {
      tepe([[-10, h * 0.62], [w * 0.3, h * 0.5], [w * 0.7, h * 0.6], [w + 10, h * 0.52]], kr("#bab18c", "#494c5e"));
      tepe([[-10, h * 0.78], [w * 0.4, h * 0.68], [w + 10, h * 0.76]], kr("#879764", "#373b4d"));
      for (const x of [0.18, 0.3, 0.82]) {
        egri(c, [[w * x - 4, h * 0.8], [w * x, h * 0.44], [w * x + 4, h * 0.8]]);
        c.fillStyle = kr("#516945", "#282d3e");
        c.fill();
      }
      kutu(c, w * 0.5, h * 0.58, 26, 18, 1);
      c.fillStyle = kr("#f4efe5", "#65687e");
      c.fill();
      c.beginPath();
      c.moveTo(w * 0.5 - 4, h * 0.58);
      c.lineTo(w * 0.5 + 13, h * 0.5);
      c.lineTo(w * 0.5 + 30, h * 0.58);
      c.fillStyle = kr("#ae6c62", "#483d50");
      c.fill();
      c.fillStyle = kr("#7c8e9f", "#dbc68e");
      c.fillRect(w * 0.5 + 9, h * 0.61, 7, 7);
    }
    if (m === "yayla") {
      tepe([[-10, h * 0.4], [w * 0.3, h * 0.22], [w * 0.6, h * 0.4], [w + 10, h * 0.26]], kr("#6d8c73", "#36414f"));
      tepe([[-10, h * 0.6], [w * 0.5, h * 0.46], [w + 10, h * 0.6]], kr("#517857", "#2b3541"));
      c.strokeStyle = kr("#7ea876", "#384751");
      c.lineWidth = 3.4;
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.moveTo(-5, h * (0.66 + i * 0.07));
        c.quadraticCurveTo(w * 0.5, h * (0.52 + i * 0.075), w + 5, h * (0.66 + i * 0.07));
        c.stroke();
      }
      c.fillStyle = "rgba(255,255,255,.4)";
      for (const [x, y] of [[0.25, 0.38], [0.75, 0.46]]) {
        elips(c, w * x, h * y, 28, 5);
        c.fill();
      }
      kutu(c, w * 0.56, h * 0.52, 22, 15, 1);
      c.fillStyle = kr("#9c7858", "#3f3a49");
      c.fill();
      c.beginPath();
      c.moveTo(w * 0.56 - 4, h * 0.53);
      c.lineTo(w * 0.56 + 11, h * 0.44);
      c.lineTo(w * 0.56 + 26, h * 0.53);
      c.fillStyle = kr("#694a38", "#2e2a3b");
      c.fill();
    }
    if (m === "deniz") {
      c.fillStyle = kr("#709db0", "#384766");
      c.fillRect(0, h * 0.5, w, h);
      c.strokeStyle = "rgba(255,255,255,.5)";
      c.lineWidth = 1.8;
      for (let i = 0; i < 7; i++) {
        const x = R() * w, y = h * (0.56 + R() * 0.3);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 14, y);
        c.stroke();
      }
      tepe([[w * 0.5, h * 0.51], [w * 0.78, h * 0.42], [w + 10, h * 0.47]], kr("#889377", "#2e3545"));
      c.beginPath();
      c.moveTo(w * 0.2, h * 0.62);
      c.lineTo(w * 0.2, h * 0.44);
      c.lineTo(w * 0.34, h * 0.6);
      c.fillStyle = "#fff";
      c.fill();
      egri(c, [[w * 0.12, h * 0.63], [w * 0.36, h * 0.63], [w * 0.31, h * 0.68], [w * 0.16, h * 0.68]], true, 0.2);
      c.fillStyle = kr("#b87269", "#503b48");
      c.fill();
      cizgi(c, [[w + 4, h], [w * 0.8, h * 0.8], [w * 0.72, h * 0.6]], kr("#6b5a49", "#2e2b39"), 7);
      for (const [x, y] of [[0.7, 0.58], [0.82, 0.62], [0.62, 0.66], [0.9, 0.56], [0.76, 0.7]]) {
        elips(c, w * x, h * y, 15, 9, 0.3);
        c.fillStyle = kr("#8b9876", "#323b44");
        c.fill();
      }
    }
    if (m === "kale") {
      tepe([[-10, h * 0.72], [w * 0.4, h * 0.46], [w * 0.7, h * 0.5], [w + 10, h * 0.7]], kr("#bca27f", "#483d50"));
      c.fillStyle = kr("#a78663", "#3a3244");
      kutu(c, w * 0.3, h * 0.34, w * 0.42, h * 0.18, 1);
      c.fill();
      for (let i = 0; i < 5; i++) c.fillRect(w * (0.3 + i * 0.093), h * 0.3, w * 0.055, h * 0.06);
      c.fillStyle = kr("#d1bda1", "#584d5f");
      for (let i = 0; i < 5; i++) {
        kutu(c, w * (i * 0.22 - 0.04), h * (0.72 + i % 2 * 0.05), w * 0.2, h * 0.4, 1);
        c.fill();
      }
      c.fillStyle = kr("#825c45", "#dbc68e");
      for (let i = 0; i < 5; i++) c.fillRect(w * (i * 0.22 + 0.04), h * (0.8 + i % 2 * 0.05), 5, 8);
    }
    if (m === "bogaz") {
      tepe([[-10, h * 0.5], [w * 0.3, h * 0.43], [w * 0.7, h * 0.5], [w + 10, h * 0.42]], kr("#788e76", "#313545"));
      c.fillStyle = kr("#7b9db1", "#2c364f");
      c.fillRect(0, h * 0.56, w, h);
      const y = h * 0.48;
      c.strokeStyle = kr("#91969f", "#d6dbf2");
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.stroke();
      for (const x of [0.24, 0.76]) {
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(w * x, h * 0.24);
        c.lineTo(w * x, h * 0.58);
        c.stroke();
      }
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(0, h * 0.44);
      c.quadraticCurveTo(w * 0.14, h * 0.42, w * 0.24, h * 0.25);
      c.quadraticCurveTo(w * 0.5, h * 0.66, w * 0.76, h * 0.25);
      c.quadraticCurveTo(w * 0.86, h * 0.42, w, h * 0.44);
      c.stroke();
      egri(c, [[w * 0.36, h * 0.68], [w * 0.66, h * 0.68], [w * 0.62, h * 0.74], [w * 0.4, h * 0.74]], true, 0.2);
      c.fillStyle = "#fff";
      c.fill();
      c.fillStyle = kr("#b87269", "#dbc68e");
      c.fillRect(w * 0.43, h * 0.64, w * 0.16, h * 0.035);
    }
  }
  var P = { x: -196, y: -352, w: 104, h: 150 };
  var PENCERE = P;
  function mutfakHazirla(tip, k, ogun, ozel2) {
    const M = MUTFAK[tip], W = 1e3, H = 760, [cv, c] = yeniTuval(W, H, k);
    c.translate(W / 2, H - 20);
    const X0 = -W / 2, UST = -(H - 20), TZ = -118;
    const sis = (a, y, h) => {
      c.save();
      c.globalAlpha = a;
      c.fillStyle = M.sis;
      c.fillRect(X0, y, W, h);
      c.restore();
    };
    c.fillStyle = M.duvar(c);
    c.fillRect(X0, UST, W, H);
    sis(0.72, UST, H);
    c.fillStyle = grad(c, UST, TZ, "rgba(60,20,40,.22)", "rgba(60,20,40,0)", "rgba(60,20,40,0)", "rgba(60,20,40,.10)");
    c.fillRect(X0, UST, W, H);
    c.fillStyle = M.fayans(c);
    c.fillRect(X0, TZ - 66, W, 70);
    sis(0.62, TZ - 66, 70);
    cizgi(c, [[X0, TZ - 66], [-X0, TZ - 66]], INK, 2.6);
    c.fillStyle = "rgba(255,255,255,.5)";
    c.fillRect(X0, TZ - 64, W, 2.4);
    for (let x = -480; x < 480; x += 80) dolapK(c, x, TZ + 14, 80, 124, M.dolap[0], M.dolap[1], M.dolap[2]);
    kutu(c, X0 - 10, TZ - 2, W + 20, 18, 2);
    boya(c, grad(c, TZ - 2, TZ + 16, M.tezgah[0], M.tezgah[1]), 2.8);
    c.fillStyle = "rgba(60,20,40,.18)";
    kutu(c, P.x - 4, P.y + 2, P.w + 16, P.h + 14, 4);
    c.fill();
    kutu(c, P.x - 9, P.y - 9, P.w + 18, P.h + 18, 4);
    boya(c, M.cerceve, 2.8);
    c.save();
    c.globalCompositeOperation = "destination-out";
    kutu(c, P.x, P.y, P.w, P.h, 2);
    c.fill();
    c.restore();
    kutu(c, P.x, P.y, P.w, P.h, 2);
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.stroke();
    kutu(c, P.x - 14, P.y + P.h + 6, P.w + 28, 11, 3);
    boya(c, M.cerceve, 2.6);
    const rx = 88, ry = -262;
    c.fillStyle = "rgba(60,20,40,.18)";
    c.fillRect(rx, ry + 8, 126, 9);
    if (M.bakir) for (let i = 0; i < 3; i++) {
      const x = rx + 22 + i * 40;
      cizgi(c, [[x, ry + 6], [x, ry + 18]], INK, 2.4);
      elips(c, x, ry + 36, 17 - i * 2, 18 - i * 2);
      boya(c, rgrad(c, x - 5, ry + 30, 2, 24, "#e8d0b7", "#bc9374", "#956545"), 2.4);
    }
    kutu(c, rx, ry, 126, 9, 2);
    boya(c, M.raf, 2.5);
    rafEsya(c, tip, rx, ry);
    elips(c, 118, -356, 27);
    boya(c, { fatma: "#b96d77", hatce: "#6c533f", nazife: "#557a9b", zekiye: "#a78a55", nevin: "#c4b17c" }[tip], 2.8);
    elips(c, 118, -356, 20.5);
    boya(c, "#fdfcf8", 2);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      c.fillStyle = INK;
      elips(c, 118 + Math.sin(a) * 16.6, -356 - Math.cos(a) * 16.6, i % 3 ? 0.9 : 1.8);
      c.fill();
    }
    {
      const s2 = ogun.saat, a = s2 % 12 / 12 * TAU;
      cizgi(c, [[118, -356], [118 + Math.sin(a) * 9.5, -356 - Math.cos(a) * 9.5]], INK, 3);
      cizgi(c, [[118, -356], [118, -371.5]], INK, 2);
      elips(c, 118, -356, 2.2);
      c.fillStyle = "#b96d77";
      c.fill();
    }
    for (let i = 0; i < 6; i++) {
      const y = -340 + i * 13, x = 182 + (i % 2 ? 6 : -6);
      if (tip === "nevin") continue;
      if (tip === "zekiye" || tip === "fatma") {
        egri(c, [[x, y - 7], [x + 7, y], [x + 3, y + 15], [x - 4, y + 4]]);
        boya(c, "#b05650", 2);
      } else {
        egri(c, [[x, y - 9], [x + 8, y + 1], [x, y + 9], [x - 8, y + 1]]);
        boya(c, "#f3f0ea", 2);
      }
    }
    kutu(c, -300, -350, 66, 82, 3);
    boya(c, "#9b7b55", 2.6);
    kutu(c, -292, -342, 50, 66, 1);
    boya(c, "#e8e0cf", 2);
    for (const [x, r] of [[-277, "#5c6653"], [-257, "#844657"]]) {
      elips(c, x, -312, 8, 9);
      boya(c, "#dbc2ae", 1.8);
      egri(c, [[x - 10, -277], [x - 8, -298], [x + 8, -298], [x + 10, -277]], true, 0.3);
      boya(c, r, 1.8);
    }
    kutu(c, 262, -430, 130, 330, 10);
    boya(c, "#f4f6f6", 2.8);
    cizgi(c, [[262, -320], [392, -320]], INK, 2.6);
    kutu(c, 272, -306, 7, 60, 3);
    boya(c, "#bcc1c4", 2);
    c.save();
    c.translate(-122, TZ - 3);
    demlik(c, tip);
    c.restore();
    if (ozel2 === "yilbasi") {
      for (let i = 0; i < 2; i++) {
        c.save();
        c.translate(P.x + 26 + i * 54, P.y - 4);
        for (let j = 0; j < 5; j++) yaprak(c, 0, 0, 17, 0.3 + j * 0.62, "#416847");
        elips(c, 0, 4, 4);
        boya(c, "#b96d77", 1.6);
        c.restore();
      }
    }
    c.save();
    c.globalCompositeOperation = "source-atop";
    c.globalAlpha = 0.4;
    c.fillStyle = M.sis;
    c.fillRect(X0, UST, W, H);
    c.restore();
    c.save();
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = ogun.isik;
    c.fillRect(X0, UST, W, H);
    c.restore();
    return { cv, W, H, k, tip, ogun };
  }
  function demlik(c, tip) {
    const r = { fatma: ["#b96d77", "#d18f97", "#8c444f"], hatce: ["#cdd1d4", "#f3f6f7", "#90969a"], nazife: ["#6789a7", "#94b1c7", "#456580"], zekiye: ["#bc9374", "#e3c2a6", "#8c5e3f"], nevin: ["#f2f1f2", "#ffffff", "#c0babe"] }[tip];
    const g = (y0, y1) => grad(c, y0, y1, r[1], r[0], r[2]);
    egri(c, [[25, -20], [46, -34], [49, -30], [28, -8]], true, 0.3);
    boya(c, r[0], 2.4);
    c.beginPath();
    c.arc(-29, -19, 13, 1.2, 5);
    c.strokeStyle = INK;
    c.lineWidth = 8;
    c.stroke();
    c.strokeStyle = r[2];
    c.lineWidth = 3.4;
    c.stroke();
    egri(c, [[-22, -36], [22, -36], [30, -14], [25, 0], [-25, 0], [-30, -14]], true, 0.35);
    boya(c, g(-36, 0), 2.6);
    egri(c, [[14, -52], [28, -62], [31, -58], [17, -44]], true, 0.3);
    boya(c, r[0], 2.3);
    egri(c, [[-12, -64], [12, -64], [19, -50], [15, -37], [-15, -37], [-19, -50]], true, 0.35);
    boya(c, g(-64, -37), 2.5);
    kutu(c, -10, -69, 20, 6, 2);
    boya(c, r[2], 2.2);
    elips(c, 0, -73, 4);
    boya(c, INK, 1);
  }
  function rafEsya(c, tip, x, y) {
    const kav = (a, r, k, e) => {
      kutu(c, x + a, y - 34, 24, 33, 4);
      boya(c, r, 2.3);
      kutu(c, x + a + 2, y - 41, 20, 8, 2);
      boya(c, k, 2.1);
      if (e) {
        kutu(c, x + a + 3, y - 24, 18, 12, 1);
        boya(c, "#fbf9f4", 1.6);
        c.fillStyle = INK;
        c.font = '700 6.6px "Baloo 2"';
        c.textAlign = "center";
        c.fillText(e, x + a + 12, y - 15.6);
      }
    };
    if (tip === "nevin") {
      kav(6, "#e1bbc4", "#c4b17c", "chia");
      kav(36, "#d4ded7", "#c4b17c", "yulaf");
      egri(c, [[x + 74, y - 1], [x + 70, y - 24], [x + 80, y - 40], [x + 90, y - 24], [x + 86, y - 1]]);
      boya(c, "#9fa4c0", 2.3);
      kutu(c, x + 98, y - 30, 20, 29, 3);
      boya(c, "#fefdfb", 2.2);
      cizgi(c, [[x + 101, y - 20], [x + 115, y - 20]], "#ad5569", 3);
      return;
    }
    kav(6, { fatma: "#b96d77", hatce: "#ac625a", nazife: "#728351", zekiye: "#a55b4c" }[tip], "#eee9de", { fatma: "salça", hatce: "çay", nazife: "zeytin", zekiye: "isot" }[tip]);
    kav(36, { fatma: "#c3ac76", hatce: "#c3ab6d", nazife: "#cab782", zekiye: "#869e5e" }[tip], "#eee9de", { fatma: "nohut", hatce: "mısır", nazife: "kekik", zekiye: "fıstık" }[tip]);
    for (let i = 0; i < 3; i++) {
      elips(c, x + 92, y - 5 - i * 7, 20, 6);
      boya(c, i % 2 ? "#ecf0f1" : "#fff", 2.2);
    }
    egri(c, [[x + 80, y - 23], [x + 104, y - 23], [x + 101, y - 36], [x + 83, y - 36]], true, 0.3);
    boya(c, "#fff", 2.2);
    cizgi(c, [[x + 83, y - 30], [x + 101, y - 30]], "#425d83", 2.6);
  }
  function mutfakCiz(c, A, s2, komsu) {
    const { tip, ogun } = A, M = MUTFAK[tip], t = s2.t, gece = ogun.saat >= 20;
    c.save();
    kutu(c, P.x, P.y, P.w, P.h, 2);
    c.clip();
    c.fillStyle = grad(c, P.y, P.y + P.h, ogun.gok[0], ogun.gok[1]);
    c.fillRect(P.x, P.y, P.w, P.h);
    c.translate(P.x, P.y);
    if (gece && ogun.saat > 21) {
      const R = rast(5);
      for (let i = 0; i < 16; i++) {
        c.fillStyle = `rgba(255,255,230,${0.4 + 0.5 * Math.sin(t * 2 + i) ** 2})`;
        elips(c, R() * P.w, R() * 60, 1.2);
        c.fill();
      }
      elips(c, 78, 26, 12);
      c.fillStyle = "#f1ebd2";
      c.fill();
      elips(c, 83, 23, 11);
      c.fillStyle = ogun.gok[0];
      c.fill();
    } else {
      elips(c, ogun.saat < 12 ? 24 : 78, ogun.saat > 15 ? 56 : 26, 13);
      c.fillStyle = ogun.saat > 15 ? "#d7ae7f" : "#eae2bd";
      c.fill();
      for (const [x, y, k] of [[20, 40, 1], [70, 22, 0.7]]) {
        const u2 = (x + t * 3 * k) % (P.w + 50) - 25;
        c.fillStyle = "rgba(255,255,255,.75)";
        for (const [a, b, r] of [[0, 0, 9], [10, 2, 7], [-10, 2, 7]]) {
          elips(c, u2 + a * k, y + b * k, r * k * 1.3, r * k * 0.8);
          c.fill();
        }
      }
    }
    manzaraCiz(c, M.manzara, P.w, P.h, gece);
    if (s2.ozel === "yilbasi") {
      const R = rast(9);
      for (let i = 0; i < 22; i++) {
        const x = (R() * P.w + Math.sin(t + i) * 6 + P.w) % P.w, y = (R() * P.h + t * (14 + R() * 12)) % P.h;
        c.fillStyle = "#fff";
        elips(c, x, y, 1.7);
        c.fill();
      }
    }
    c.globalAlpha = gece ? 0.12 : 0.34;
    c.fillStyle = M.sis;
    c.fillRect(0, 0, P.w, P.h);
    c.globalAlpha = 1;
    c.translate(-P.x, -P.y);
    if (komsu) komsu();
    if (!komsu) {
      c.strokeStyle = M.cerceve;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(P.x + P.w / 2, P.y);
      c.lineTo(P.x + P.w / 2, P.y + P.h);
      c.stroke();
    }
    for (const i of [0, 1]) {
      const x = i ? P.x + P.w : P.x, d = i ? -1 : 1, sl = Math.sin(t * 1.1 + i) * 2, g = komsu ? 15 : 34;
      egri(c, [[x, P.y - 4], [x + d * (g + 12), P.y - 4], [x + d * g, P.y + 50], [x + d * (g * 0.5) + sl, P.y + 96], [x + d * (g * 0.75) + sl, P.y + P.h + 4], [x, P.y + P.h + 4]], true, 0.4);
      c.fillStyle = "rgba(255,255,255,.78)";
      c.fill();
      c.strokeStyle = "rgba(59,26,28,.5)";
      c.lineWidth = 1.6;
      c.stroke();
      c.strokeStyle = "rgba(180,170,190,.6)";
      c.lineWidth = 1.4;
      for (const f3 of [0.3, 0.6, 0.85]) {
        c.beginPath();
        c.moveTo(x + d * (g + 6) * f3, P.y);
        c.quadraticCurveTo(x + d * g * f3, P.y + 60, x + d * g * 0.55 * f3 + sl, P.y + P.h);
        c.stroke();
      }
    }
    c.restore();
    c.save();
    c.imageSmoothingEnabled = true;
    c.drawImage(A.cv, -A.W / 2, -(A.H - 20), A.W, A.H);
    c.restore();
    c.beginPath();
    c.moveTo(P.x - 6, P.y - 10);
    for (let i = 0; i < 9; i++) {
      const a = P.x - 6 + i * 13, y = P.y + 13;
      c.lineTo(a, y);
      c.quadraticCurveTo(a + 6.5, y + 11, a + 13, y);
    }
    c.lineTo(P.x + P.w + 7, P.y - 10);
    c.closePath();
    boya(c, "rgba(255,253,248,.96)", 2.2);
    for (let i = 0; i < 9; i++) {
      elips(c, P.x + 0.5 + i * 13, P.y + 9, 2.4);
      c.fillStyle = "rgba(120,90,120,.28)";
      c.fill();
    }
    c.save();
    c.translate(104, -121);
    const f2 = Math.sin(t * 16) * (s2.kaynat || 0) * 1.4;
    kutu(c, -44, -3, 88, 7, 2);
    boya(c, "#3e383c", 2.2);
    for (let i = -3; i < 4; i++) {
      egri(c, [[i * 9 - 4, -3], [i * 9, -11 - Math.sin(t * 20 + i) * 2], [i * 9 + 4, -3]]);
      c.fillStyle = "#85adcb";
      c.fill();
    }
    for (const i of [-1, 1]) {
      elips(c, i * 39, -30, 8, 5);
      c.strokeStyle = INK;
      c.lineWidth = 7;
      c.stroke();
      c.strokeStyle = "#9da3a7";
      c.lineWidth = 3;
      c.stroke();
    }
    kutu(c, -36, -45, 72, 37, [3, 3, 11, 11]);
    boya(c, grad(c, -45, -8, "#fdfdfb", "#e1e4e6"), 2.6);
    c.fillStyle = "#425d83";
    c.fillRect(-35, -44, 70, 5);
    cicek(c, 0, -23, 9, "#b96d77", "#cdb572");
    yaprak(c, 8, -22, 11, 0.2, "#577649");
    yaprak(c, -8, -22, 11, 2.9, "#577649");
    c.save();
    c.translate(0, -46 + f2);
    c.rotate(f2 * 0.02);
    egri(c, [[-39, 0], [-24, -10], [24, -10], [39, 0]], true, 0.3);
    boya(c, "#fdfdfb", 2.5);
    c.fillStyle = "#425d83";
    c.fillRect(-36, -2.6, 72, 3);
    elips(c, 0, -12, 5);
    boya(c, INK, 1);
    c.restore();
    c.restore();
    buhar2(c, 104, -178, t, 0.34 + (s2.kaynat || 0) * 0.4, 3);
    buhar2(c, -92, -160, t + 3, 0.3, 2);
    if (s2.ozel === "yilbasi") isikZinciri(c, t);
  }
  function buhar2(c, x, y, t, a, n) {
    for (let i = 0; i < n; i++) {
      const f2 = (t * 0.32 + i / n) % 1;
      c.globalAlpha = Math.sin(f2 * Math.PI) * a;
      c.fillStyle = "#fff";
      elips(c, x + Math.sin(t * 1.4 + i * 2) * 8 + (i - 1) * 8, y - f2 * 62, 7 + f2 * 13, 6 + f2 * 11);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  function isikZinciri(c, t) {
    const y0 = -400;
    c.beginPath();
    c.moveTo(-500, y0);
    const N = 10, W = 100;
    for (let i = 0; i < N; i++) c.quadraticCurveTo(-500 + W * (i + 0.5), y0 + 44, -500 + W * (i + 1), y0);
    c.strokeStyle = "#39503f";
    c.lineWidth = 2.6;
    c.stroke();
    const r = ["#d78284", "#d1ba6d", "#77b4cf", "#99c287", "#e4aacc"];
    let k = 0;
    for (let i = 0; i < N; i++) for (const u2 of [0.15, 0.38, 0.62, 0.85]) {
      const x = -500 + W * (i + u2), y = y0 + 2 * u2 * (1 - u2) * 44 + 7, on = 0.5 + 0.12 * Math.sin(t * 0.8 + k * 1.7);
      c.globalAlpha = on * 0.3;
      elips(c, x, y, 12);
      c.fillStyle = r[k % 5];
      c.fill();
      c.globalAlpha = 1;
      elips(c, x, y, 4.4, 6);
      boya(c, r[k % 5], 1.6);
      k++;
    }
  }
  var ORTU_DESEN = {
    kiraz: ["#faf5ef", (x) => {
      for (const [a, b] of [[18, 22], [58, 60]]) {
        x.strokeStyle = "#577649";
        x.lineWidth = 2.4;
        x.beginPath();
        x.moveTo(a - 6, b + 6);
        x.quadraticCurveTo(a - 3, b - 8, a + 6, b - 13);
        x.moveTo(a + 8, b + 7);
        x.quadraticCurveTo(a + 8, b - 5, a + 6, b - 13);
        x.stroke();
        yaprak(x, a + 6, b - 13, 13, -0.2, "#759662");
        for (const o of [-7, 8]) {
          x.fillStyle = "#b6626c";
          x.beginPath();
          x.arc(a + o, b + 9, 7, 0, TAU);
          x.fill();
          x.fillStyle = "rgba(255,255,255,.75)";
          x.beginPath();
          x.ellipse(a + o - 2.4, b + 6.6, 2.2, 1.4, -0.6, 0, TAU);
          x.fill();
        }
      }
      x.fillStyle = "#e3c5c0";
      for (const [a, b] of [[60, 18], [18, 60]]) {
        x.beginPath();
        x.arc(a, b, 3, 0, TAU);
        x.fill();
      }
    }, "#b6626c"],
    limon: ["#e4edef", (x) => {
      for (const [a, b, r] of [[20, 20, 0.5], [60, 58, -0.5]]) {
        x.save();
        x.translate(a, b);
        x.rotate(r);
        x.fillStyle = "#d0be79";
        x.beginPath();
        x.ellipse(0, 0, 14, 10, 0, 0, TAU);
        x.fill();
        x.beginPath();
        x.ellipse(14, 0, 4, 3, 0, 0, TAU);
        x.fill();
        x.fillStyle = "rgba(255,255,255,.55)";
        x.beginPath();
        x.ellipse(-4, -4, 4, 2, 0, 0, TAU);
        x.fill();
        yaprak(x, -11, -2, 15, 3.6, "#647f5a");
        x.restore();
      }
      x.strokeStyle = "#fff";
      x.lineWidth = 2;
      x.beginPath();
      x.arc(60, 18, 8, 0, TAU);
      x.moveTo(26, 60);
      x.arc(18, 60, 8, 0, TAU);
      x.stroke();
    }, "#c7b26c"],
    kare: ["#fcf9f5", (x) => {
      x.fillStyle = "rgba(208,40,58,.55)";
      x.fillRect(0, 0, 40, 80);
      x.fillRect(0, 0, 80, 40);
    }, "#b25f68"],
    cini: ["#fcfdfe", (x) => {
      for (const [a, b] of [[20, 20], [60, 60]]) {
        cicek(x, a, b, 16, "#486e98", "#b87269", 6);
        x.strokeStyle = "#4f928a";
        x.lineWidth = 2.4;
        x.beginPath();
        x.arc(a, b, 18, 0.4, 2.6);
        x.stroke();
      }
      for (const [a, b] of [[60, 20], [20, 60]]) {
        yaprak(x, a, b, 15, 0.8, "#4f928a");
        yaprak(x, a, b, 15, 3.9, "#4f928a");
        x.fillStyle = "#b87269";
        x.beginPath();
        x.arc(a, b, 3.4, 0, TAU);
        x.fill();
      }
    }, "#486e98"],
    gul: ["#a27a80", (x) => {
      for (const [a, b, k] of [[22, 22, 1], [62, 60, 0.85]]) {
        yaprak(x, a, b, 22 * k, 2.4, "#4d6c53");
        yaprak(x, a, b, 22 * k, 0.5, "#4d6c53");
        for (const [r, s2] of [["#cc909c", 14], ["#e0b2bc", 10], ["#cc909c", 6], ["#a76575", 3]]) {
          x.fillStyle = r;
          x.beginPath();
          x.arc(a, b, s2 * k, 0, TAU);
          x.fill();
        }
      }
      x.fillStyle = "#c4ae7f";
      for (const [a, b] of [[62, 20], [22, 62]]) {
        x.beginPath();
        x.arc(a, b, 2.6, 0, TAU);
        x.fill();
      }
    }, "#c4ae7f"]
  };
  function sofraHazirla(id, k) {
    const [zemin, f2, sus] = ORTU_DESEN[id] || ORTU_DESEN.kiraz, W = 1e3, H = 560, [cv, c] = yeniTuval(W, H, k);
    c.translate(W / 2, 10);
    const D3 = desen(c, "ortu-" + id, 80, 80, (x) => {
      f2(x);
      x.globalAlpha = id === "kare" ? 0.78 : id === "gul" ? 0.74 : 0.72;
      x.fillStyle = zemin;
      x.fillRect(0, 0, 80, 80);
      x.globalAlpha = 1;
      x.globalCompositeOperation = "destination-over";
      x.fillStyle = zemin;
      x.fillRect(0, 0, 80, 80);
    });
    c.save();
    c.beginPath();
    c.rect(-W / 2, 0, W, 204);
    c.clip();
    c.fillStyle = zemin;
    c.fillRect(-W / 2, 0, W, 210);
    const N = 51;
    for (let i = 0; i < N; i++) {
      const y0 = i * 4, u2 = y0 / 204, sx = lerp(0.62, 1, u2);
      c.save();
      c.beginPath();
      c.rect(-W / 2, y0, W, 4.6);
      c.clip();
      c.translate(0, y0);
      c.scale(sx, sx * 0.62);
      c.translate(0, -(y0 * lerp(1.9, 1.62, u2) / 1));
      c.fillStyle = D3;
      c.fillRect(-W, -40, W * 2, 1200);
      c.restore();
    }
    c.fillStyle = grad(c, 0, 204, "rgba(70,50,50,.18)", "rgba(70,50,50,.02)", "rgba(255,255,255,0)", "rgba(255,255,255,.12)");
    c.fillRect(-W / 2, 0, W, 204);
    c.restore();
    c.save();
    c.translate(0, 204);
    c.fillStyle = zemin;
    c.fillRect(-W / 2, 0, W, 400);
    c.fillStyle = grad(c, 0, 340, "rgba(80,60,60,.26)", "rgba(80,60,60,.16)", "rgba(80,60,60,.24)");
    c.fillRect(-W / 2, 0, W, 400);
    for (let x = -480; x < 500; x += 96) {
      c.fillStyle = "rgba(60,10,30,.10)";
      egri(c, [[x, 0], [x + 14, 0], [x + 24, 400], [x - 12, 400]], true, 0.2);
      c.fill();
    }
    c.restore();
    cizgi(c, [[-W / 2, 0], [W / 2, 0]], INK, 3);
    c.beginPath();
    c.moveTo(-W / 2, 196);
    for (let x = -W / 2; x < W / 2; x += 26) {
      c.lineTo(x, 214);
      c.quadraticCurveTo(x + 13, 234, x + 26, 214);
    }
    c.lineTo(W / 2, 196);
    c.closePath();
    boya(c, "#fdfcfa", 2.4);
    for (let x = -W / 2; x < W / 2; x += 26) {
      elips(c, x + 13, 215, 4.6);
      c.strokeStyle = "rgba(120,70,90,.45)";
      c.lineWidth = 1.6;
      c.stroke();
      for (let j = 0; j < 5; j++) {
        const a = Math.PI * (j / 4);
        c.fillStyle = "rgba(120,70,90,.35)";
        elips(c, x + 13 + Math.cos(a) * 9, 213 + Math.sin(a) * 9.6, 1.3);
        c.fill();
      }
      c.fillStyle = sus;
      elips(c, x, 204, 1.9);
      c.fill();
    }
    return { cv, W, H };
  }
  function sofraCiz(c, S) {
    c.drawImage(S.cv, -S.W / 2, -10, S.W, S.H);
  }
  function cayCiz(c, t) {
    elips(c, 0, 6, 23, 8.5);
    boya(c, "#fff", 2.3);
    elips(c, 0, 5, 16, 5);
    c.strokeStyle = "#b96d77";
    c.lineWidth = 1.8;
    c.stroke();
    egri(c, [[-12, -36], [12, -36], [8, -18], [12, -4], [7, 4], [-7, 4], [-12, -4], [-8, -18]], true, 0.42);
    boya(c, "rgba(235,245,248,.65)", 2.3);
    egri(c, [[-11, -30], [11, -30], [7.6, -18], [11, -4], [6.4, 3], [-6.4, 3], [-11, -4], [-7.6, -18]], true, 0.42);
    c.fillStyle = grad(c, -30, 3, "#b46652", "#823d33");
    c.fill();
    elips(c, 0, -30, 10.6, 2.8);
    c.fillStyle = "#c68b76";
    c.fill();
    c.fillStyle = "rgba(255,255,255,.65)";
    egri(c, [[-7, -28], [-4.6, -28], [-3.4, -17], [-5, -16]]);
    c.fill();
    buhar2(c, 0, -40, t, 0.3, 2);
  }

  // src/gorunum.js
  var YER2 = { tabak: [0, 112], kedi: [146, -52], saksi: [-150, 46], dede: [-190, -132], agiz: [0, 330] };
  function gorunum(tuval) {
    const c = tuval.getContext("2d", { alpha: false });
    const V2 = {
      W: 400,
      H: 866,
      k: 1,
      T: 520,
      cx: 200,
      tip: "fatma",
      ogun: 0,
      ortu: "kiraz",
      kediTur: "tekir",
      ozel: "",
      t: 0,
      yaw: 0,
      ifade: "sevecen",
      poz: "kepce",
      pozT: 1,
      kon: 0,
      zipla: 0,
      egim: 0,
      kirp: 0,
      kirpT: 2,
      gozx: 0,
      gozy: 0.3,
      par: [],
      sars: 0,
      sarsK: 0,
      flas: 0,
      karanlik: 0,
      kediHal: "bekle",
      kediT: 0,
      saksiSars: 0,
      dede: 0,
      dedeYuz: "gul",
      dedeKon: 0,
      komsu: 0,
      komsuKon: 0,
      tabakDus: 1,
      tabakId: null,
      gecici: null,
      gecT: 0,
      terlik: null,
      unlem: 0,
      yakin: 0,
      gecis: 0,
      altAlan: 330,
      dokun: null,
      bos: true
    };
    let A, S, eskiA;
    const dpr = () => Math.min(2.5, window.devicePixelRatio || 1) * (V2.kalite || 1);
    function hazirla() {
      const k = Math.min(3, V2.k * dpr());
      A = mutfakHazirla(V2.tip, k, OGUN[V2.ogun], V2.ozel);
      S = sofraHazirla(V2.ortu, k);
    }
    V2.boyut = () => {
      const w = tuval.clientWidth || innerWidth, h = tuval.clientHeight || innerHeight, d = dpr();
      tuval.width = Math.round(w * d);
      tuval.height = Math.round(h * d);
      V2.k = Math.min(w / 400, h / 780);
      V2.W = w / V2.k;
      V2.H = h / V2.k;
      V2.cx = V2.W / 2;
      V2.T = V2.H - V2.altAlan;
      YER2.agiz[1] = V2.altAlan + 20;
      hazirla();
    };
    V2.kur = (o) => {
      let y = false;
      for (const k in o) if (V2[k] !== o[k]) {
        if (k === "tip" || k === "ogun") {
          eskiA = A;
          V2.gecis = 1;
        }
        V2[k] = o[k];
        y = true;
      }
      if (y && tuval.width) hazirla();
    };
    V2.goster = (ifade, sure = 1, poz) => {
      V2.gecici = { ifade, poz };
      V2.gecT = sure;
    };
    V2.salla = (k = 6) => {
      V2.sars = 1;
      V2.sarsK = k;
    };
    const ekle = (p) => {
      if (V2.par.length < 160) V2.par.push({ t: 0, sure: 1, ...p });
    };
    V2.kivilcim = (x, y, n, renk, hiz = 120) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, h = hiz * (0.4 + Math.random() * 0.8);
        ekle({ tip: "nokta", x, y, vx: Math.cos(a) * h, vy: Math.sin(a) * h - 60, g: 340, r: 2 + Math.random() * 3, renk: Array.isArray(renk) ? renk[i % renk.length] : renk, sure: 0.5 + Math.random() * 0.4 });
      }
    };
    V2.yazi = (m, x, y, renk = "#fff", b = 24, sure = 0.95) => ekle({ tip: "yazi", m, x, y, renk, b, sure });
    V2.kalp = (n = 1, x = 40, y = -270) => {
      for (let i = 0; i < n; i++) ekle({ tip: "kalp", x: x + Math.random() * 40 - 20, y, vx: Math.random() * 40 - 20, vy: -60 - Math.random() * 40, r: 8 + Math.random() * 5, sure: 1.2, bekle: i * 0.1 });
    };
    V2.altin = (n, x = 0, y = 100) => {
      for (let i = 0; i < Math.min(9, n); i++) ekle({ tip: "altin", x: x + Math.random() * 60 - 30, y, bekle: i * 0.05, sure: 0.8 });
    };
    V2.ucur = (id, i, nereye, n = 1) => {
      const P3 = nereye === "agiz" ? YER2.agiz : nereye === "kedi" ? [YER2.kedi[0], YER2.kedi[1] - 4] : [YER2.saksi[0], YER2.saksi[1] - 70];
      for (let j = 0; j < n; j++) ekle({ tip: "lokma", id, i: i + j, x: (Math.random() - 0.5) * 50, y: YER2.tabak[1] - 14, hx: P3[0], hy: P3[1], nereye, bekle: j * 0.06, sure: nereye === "agiz" ? 0.26 : 0.34 });
    };
    V2.terlikAt = () => {
      V2.terlik = { t: 0 };
    };
    V2.kediYap = (hal, sr) => {
      V2.kediHal = hal;
      V2.kediT = sr;
    };
    V2.nerede = (px0, py0) => {
      const R = tuval.getBoundingClientRect(), px = px0 - R.left, py = py0 - R.top;
      const x = px / V2.k - V2.cx, y = py / V2.k - V2.T;
      if (V2.dede > 0.5 && x < -34 && y > -230 && y < 2) return "dede";
      if (x > 86 && y > -150 && y < 44) return "kedi";
      if (x < -96 && y > -80 && y < 66) return "saksi";
      if (Math.abs(x) < 128 && y > 30 && y < 206) return "tabak";
      if (Math.abs(x) < 110 && y < 0 && y > -340) return "babaanne";
      return "";
    };
    function hedefler(s2, dt) {
      let yaw = 0, ifade = "sevecen", poz = V2.bakPoz || "kepce", gx = Math.sin(V2.t * 0.7) * 0.25, gy = 0.55, tel = false;
      if (s2) {
        const g = s2.gonul;
        switch (s2.faz) {
          case "servis":
            poz = "ver";
            V2.pozT = clamp(s2.fazT / Math.max(0.2, s2.fazSure * 0.8), 0, 1);
            ifade = "konusan";
            break;
          case "bak":
            ifade = s2.bosta > 1.5 ? g > 40 ? "supheli" : "kizgin" : g > 58 ? "sevecen" : g > 28 ? "bekleyen" : "uzgun";
            gy = s2.yemek ? 0.8 : 0.3;
            break;
          case "numara":
            yaw = 1.84;
            poz = "karistir";
            ifade = "supheli";
            gx = -1;
            gy = 0.3;
            break;
          case "gidis":
          case "don":
            yaw = Math.PI;
            poz = "karistir";
            break;
          case "telefon":
            yaw = 2.5;
            poz = "telefon";
            tel = true;
            break;
          case "uyari":
            yaw = 2.86;
            poz = "sofra";
            break;
          case "donus":
            yaw = 0;
            ifade = "supheli";
            poz = "sofra";
            break;
          case "yakala":
            ifade = s2.fazT < 0.34 ? "saskin" : "kizgin";
            poz = s2.fazT < 0.34 ? "yanak" : "isaret";
            break;
          case "kus":
            ifade = "uzgun";
            poz = "kavusuk";
            yaw = s2.fazT > 1.5 ? 2.3 : 0.35;
            break;
          case "doy":
            ifade = "mutlu";
            poz = "dua";
            break;
        }
      } else poz = V2.menuPoz || "el";
      if (V2.gecT > 0 && yaw === 0) {
        V2.gecT -= dt;
        if (V2.gecici.ifade) ifade = V2.gecici.ifade;
        if (V2.gecici.poz) poz = V2.gecici.poz;
      }
      V2.hYaw = yaw;
      V2.ifade = ifade;
      V2.poz = poz;
      V2.gozx = lerp(V2.gozx, gx, 0.15);
      V2.gozy = lerp(V2.gozy, gy, 0.15);
      V2.tel = tel;
    }
    V2.ciz = (dt, s2, U = {}) => {
      V2.t += dt;
      const t = V2.t, d = dpr();
      hedefler(s2, dt);
      const hizli = s2 && (s2.faz === "donus" || s2.faz === "yakala") ? 21 : 11;
      V2.yaw += (V2.hYaw - V2.yaw) * (1 - Math.exp(-dt * hizli));
      V2.kirpT -= dt;
      if (V2.kirpT < 0) {
        V2.kirp = 1;
        if (V2.kirpT < -0.12) {
          V2.kirp = 0;
          V2.kirpT = 1.6 + Math.random() * 3;
        }
      }
      V2.sars = Math.max(0, V2.sars - dt * 2.6);
      V2.flas = Math.max(0, V2.flas - dt * 3);
      V2.saksiSars = Math.max(0, V2.saksiSars - dt * 2.2);
      V2.kediT -= dt;
      if (V2.kediT < 0) V2.kediHal = s2 && s2.kedi >= s2.kediKap - 0.6 ? "tok" : "bekle";
      const ol = s2 && s2.olay;
      V2.dede += ((ol === "soda" || ol === "ittir" ? 1 : 0) - V2.dede) * (1 - Math.exp(-dt * 9));
      V2.komsu += ((ol === "komsu" ? 1 : 0) - V2.komsu) * (1 - Math.exp(-dt * 7));
      if (ol === "soda") {
        V2.dedeEsya = "soda";
        V2.dedeYuz = "gul";
      }
      if (ol === "ittir") {
        V2.dedeEsya = "tabak";
        V2.dedeYuz = "sinsi";
      }
      V2.karanlik += ((s2 && s2.karanlik > 0 ? 1 : 0) - V2.karanlik) * (1 - Math.exp(-dt * 14));
      V2.zipla = Math.max(0, V2.zipla - dt * 60);
      V2.gecis = Math.max(0, V2.gecis - dt * 1.8);
      c.setTransform(d * V2.k, 0, 0, d * V2.k, 0, 0);
      c.lineJoin = c.lineCap = "round";
      const sx = V2.sars * V2.sarsK * Math.sin(t * 71), sy = V2.sars * V2.sarsK * Math.cos(t * 83);
      c.translate(V2.cx + sx, V2.T + sy);
      if (V2.yakin) {
        const z = 1 + V2.yakin * 0.06;
        c.translate(0, -200);
        c.scale(z, z);
        c.translate(0, 200);
      }
      const kaynat = s2 && (s2.faz === "don" || s2.faz === "numara" && 0) ? 1 : s2 ? 0.1 : 0.4;
      const komsuF = V2.komsu > 0.03 ? () => {
        c.save();
        c.translate(PENCERE.x + 52, PENCERE.y + 74 + (1 - V2.komsu) * 120);
        c.scale(0.98, 0.98);
        komsuCiz(c, { t, kon: V2.komsuKon, gozx: 0.9, gozy: 0.8 });
        c.restore();
      } : null;
      mutfakCiz(c, A, { t, kaynat, ozel: V2.ozel }, komsuF);
      if (V2.gecis > 0 && eskiA && eskiA.cv.width === A.cv.width) {
        c.globalAlpha = V2.gecis;
        mutfakCiz(c, eskiA, { t, kaynat, ozel: V2.ozel }, komsuF);
        c.globalAlpha = 1;
      }
      c.save();
      c.translate(0, -160 + (s2 && s2.faz === "don" ? Math.sin(t * 12) * 0.8 : 0));
      babaanneCiz(c, { tip: V2.tip, yaw: V2.yaw, ifade: V2.ifade, poz: V2.poz, pozT: V2.pozT, kon: V2.kon, t, gozx: V2.gozx, gozy: V2.gozy, kirp: V2.kirp, egim: Math.sin(t * 0.9) * 0.025 + (V2.tel ? 0.12 : 0), zipla: V2.zipla, ozel: V2.ozel === "yilbasi" ? "yilbasi" : "", yas: s2 && s2.faz === "kus", parla: s2 && s2.faz === "numara" ? Math.max(0, Math.sin(t * 5)) * 0.8 : 0 });
      c.restore();
      if (s2 && s2.faz === "uyari" || V2.unlem > 0) {
        V2.unlem -= dt;
        unlem(c, 74, -318 + Math.sin(t * 30) * 2);
      }
      if (V2.tel) {
        for (let i = 0; i < 3; i++) {
          const f2 = (t * 1.2 + i / 3) % 1;
          c.globalAlpha = 1 - f2;
          c.beginPath();
          c.arc(84, -238, 12 + f2 * 26, -1, 0.6);
          c.strokeStyle = "#fff";
          c.lineWidth = 3.4;
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      if (V2.dede > 0.02) {
        c.save();
        c.beginPath();
        c.rect(-V2.W, -500, V2.W * 2, 503);
        c.clip();
        c.translate(YER2.dede[0] - (1 - V2.dede) * 190, YER2.dede[1]);
        c.rotate((1 - V2.dede) * -0.3);
        c.scale(1.02, 1.02);
        dedeCiz(c, { t, esya: V2.dedeEsya, yuz: V2.dedeYuz, kon: V2.dedeKon });
        c.restore();
      }
      sofraCiz(c, S);
      c.save();
      c.translate(...YER2.kedi);
      c.beginPath();
      c.rect(-110, -130, 260, 64 + 130 - 4);
      c.clip();
      c.scale(1.02, 1.02);
      const ist = s2 && s2.yemek && YEMEK[s2.yemek.id].kedi ? 1 : 0;
      kediCiz(c, { tur: V2.kediTur, t, hal: V2.kediHal, tok: s2 ? clamp(s2.kedi / s2.kediKap, 0, 1) : 0.1, gozx: s2 && s2.yemek ? -0.9 : Math.sin(t * 0.6), gozy: 0.5, kirp: V2.kirp, istah: ist });
      c.restore();
      c.save();
      c.translate(...YER2.saksi);
      saksiCiz(c, { t, dolu: s2 ? clamp(s2.saksi / s2.saksiKap, 0, 1) : 0.25, sars: V2.saksiSars, tip: V2.tip });
      c.restore();
      c.save();
      c.translate(160, 156);
      cayCiz(c, t);
      c.restore();
      if (s2) {
        s2.sira.forEach((y, i) => {
          c.save();
          c.translate(-138, 160 - i * 15);
          c.scale(0.46, 0.46);
          tabakCiz(c);
          c.restore();
        });
        if (s2.sira.length) {
          const y = s2.sira[s2.sira.length - 1];
          c.save();
          c.translate(-138, 160 - (s2.sira.length - 1) * 15 - 3);
          yemekCiz(c, y.id, y.kalan, t, 0.5);
          c.restore();
        }
        V2.tabakDus = Math.min(1, V2.tabakDus + dt * 4.4);
        const q = geri(V2.tabakDus);
        c.save();
        c.translate(YER2.tabak[0], YER2.tabak[1] - (1 - q) * 90);
        c.scale(1.16, 1.16);
        if (s2.yemek) {
          c.globalAlpha = clamp(V2.tabakDus * 3, 0, 1);
          tabakCiz(c);
          if (s2.yemek.altin) {
            elips(c, 0, 0, 97, 41.5);
            c.strokeStyle = "#d9af43";
            c.lineWidth = 7;
            c.stroke();
            for (let i = 0; i < 5; i++) {
              const a = t * 1.4 + i * 1.256;
              pirilti(c, Math.cos(a) * 97, Math.sin(a) * 41, 5 + 3 * Math.sin(t * 6 + i));
            }
          }
          yemekCiz(c, s2.yemek.id, s2.yemek.kalan, t, 1.24);
        } else {
          tabakCiz(c);
          if (V2.sonId) yemekCiz(c, V2.sonId, 0, t, 1.24);
        }
        c.restore();
      } else if (V2.menuYemek) {
        c.save();
        c.translate(...YER2.tabak);
        c.scale(1.16, 1.16);
        tabakCiz(c);
        yemekCiz(c, V2.menuYemek, 9, t, 1.24);
        c.restore();
      }
      parcaciklar(dt);
      if (V2.karanlik > 0.01) karanlikCiz(t);
      if (V2.dokun) isaretCiz(V2.dokun, t);
      if (V2.terlik) terlikCiz(dt);
      c.setTransform(d * V2.k, 0, 0, d * V2.k, 0, 0);
      if (s2 && !s2.bitti) {
        const m = clamp((s2.mide - 72) / 28, 0, 1), g = clamp((30 - s2.gonul) / 30, 0, 1);
        if (m > 0) kenar("120,170,40", m * (0.3 + 0.1 * Math.sin(t * 2.4)));
        if (g > 0) kenar("190,20,50", g * (0.3 + 0.1 * Math.sin(t * 2.4)));
      }
      if (V2.flas > 0) {
        c.fillStyle = `rgba(255,255,255,${V2.flas * 0.7})`;
        c.fillRect(0, 0, V2.W, V2.H);
      }
      if (U.karart) {
        c.fillStyle = `rgba(48,10,28,${U.karart})`;
        c.fillRect(0, 0, V2.W, V2.H);
      }
    };
    function kenar(r, a) {
      const g = c.createRadialGradient(V2.W / 2, V2.H * 0.5, V2.H * 0.32, V2.W / 2, V2.H * 0.5, V2.H * 0.68);
      g.addColorStop(0, `rgba(${r},0)`);
      g.addColorStop(1, `rgba(${r},${a})`);
      c.fillStyle = g;
      c.fillRect(0, 0, V2.W, V2.H);
    }
    function karanlikCiz(t) {
      const a = V2.karanlik;
      c.save();
      c.fillStyle = `rgba(12,10,40,${a * 0.8})`;
      c.fillRect(-V2.W, -V2.T - 20, V2.W * 2, V2.H + 60);
      c.globalCompositeOperation = "lighter";
      c.fillStyle = rgrad(c, 104, -128, 4, 120, `rgba(90,150,255,${0.32 * a})`, "rgba(90,150,255,0)");
      c.fillRect(-20, -260, 250, 250);
      c.fillStyle = rgrad(c, 0, 105, 10, 170, `rgba(255,190,110,${(0.34 + Math.sin(t * 9) * 0.03) * a})`, "rgba(255,190,110,0)");
      c.fillRect(-200, -70, 400, 340);
      for (const i of [-1, 1]) {
        const x = YER2.kedi[0] + i * 16.4, y = YER2.kedi[1] - 31;
        c.fillStyle = rgrad(c, x, y, 1, 13, `rgba(200,255,120,${a})`, "rgba(200,255,120,0)");
        elips(c, x, y, 13);
        c.fill();
      }
      c.restore();
    }
    function parcaciklar(dt) {
      const P3 = V2.par;
      for (let i = P3.length - 1; i >= 0; i--) {
        const p = P3[i];
        if (p.bekle > 0) {
          p.bekle -= dt;
          continue;
        }
        p.t += dt;
        const u2 = p.t / p.sure;
        if (u2 >= 1) {
          if (p.tip === "lokma" && p.nereye !== "agiz") V2.kivilcim(p.hx, p.hy, 5, YEMEK[p.id].renk, 60);
          P3.splice(i, 1);
          continue;
        }
        c.save();
        if (p.tip === "nokta") {
          p.vy += p.g * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          c.globalAlpha = 1 - u2 * u2;
          elips(c, p.x, p.y, p.r);
          c.fillStyle = p.renk;
          c.fill();
        } else if (p.tip === "kalp") {
          p.x += p.vx * dt + Math.sin(p.t * 6) * 0.6;
          p.y += p.vy * dt;
          c.globalAlpha = 1 - u2 * u2;
          c.translate(p.x, p.y);
          kalpCiz(c, p.r);
        } else if (p.tip === "altin") {
          const q = ease(u2);
          c.translate(lerp(p.x, 0, q), lerp(p.y, -V2.T + 60, q) - Math.sin(u2 * Math.PI) * 30);
          c.scale(Math.cos(p.t * 14), 1);
          altinCiz(c, 11);
        } else if (p.tip === "yazi") {
          const q = geri(Math.min(1, u2 * 4));
          c.globalAlpha = u2 > 0.7 ? (1 - u2) / 0.3 : 1;
          c.translate(clamp(p.x, -V2.cx + 60, V2.cx - 60), p.y - u2 * 46);
          c.scale(q, q);
          c.font = p.m.length > 13 ? `800 ${p.b * 0.98}px "Baloo 2"` : `${p.b * 1.12}px Shrikhand`;
          c.textAlign = "center";
          c.lineWidth = p.b * 0.32;
          c.strokeStyle = INK;
          c.strokeText(p.m, 0, 0);
          c.fillStyle = p.renk;
          c.fillText(p.m, 0, 0);
        } else if (p.tip === "lokma") {
          const q = p.nereye === "agiz" ? u2 * u2 : ease(u2), x = lerp(p.x, p.hx, q), y = lerp(p.y, p.hy, q) - (p.nereye === "agiz" ? Math.sin(u2 * Math.PI) * 26 : Math.sin(u2 * Math.PI) * 90);
          c.translate(x, y);
          if (p.nereye === "agiz") {
            c.save();
            c.scale(1 + u2 * 0.9, 1 + u2 * 0.9);
            catal(c);
            c.restore();
          }
          c.rotate(p.nereye === "agiz" ? 0 : p.t * 12);
          parcaCiz(c, p.id, p.i, p.nereye === "agiz" ? 1.2 + u2 * 1.1 : 1.24 - u2 * 0.5);
        }
        c.restore();
      }
    }
    function terlikCiz(dt) {
      const T = V2.terlik;
      T.t += dt;
      const u2 = T.t / 0.42;
      if (u2 < 1) {
        const q = u2 * u2;
        c.save();
        c.translate(lerp(96, -10, q), lerp(-210, 20, q) - Math.sin(u2 * Math.PI) * 90);
        c.rotate(u2 * 11);
        const k = 0.4 + q * 3.4;
        c.scale(k, k);
        terlik(c);
        c.restore();
      } else if (!T.vur) {
        T.vur = 1;
        V2.flas = 0.22;
        V2.salla(9);
        V2.onTerlik && V2.onTerlik();
      } else if (T.t < 1.25) {
        const s2 = clamp((T.t - 0.6) / 0.6, 0, 1);
        c.save();
        c.translate(-10, 20 + s2 * s2 * 420);
        c.rotate(-0.5 + s2 * 0.5);
        c.scale(3.7, 3.7);
        terlik(c);
        c.restore();
        if (T.t < 0.75) for (let i = 0; i < 7; i++) {
          const a = i / 7 * TAU + 0.3;
          pirilti(c, -10 + Math.cos(a) * 128, 20 + Math.sin(a) * 118, 17);
        }
      } else V2.terlik = null;
    }
    function isaretCiz(ad, t) {
      const P3 = { tabak: [0, 112], kedi: [146, -52], saksi: [-150, 10], dede: [-96, -66] }[ad];
      if (!P3) return;
      const f2 = t * 1.3 % 1;
      c.save();
      c.translate(...P3);
      c.globalAlpha = 1 - f2;
      elips(c, 0, 0, 36 + f2 * 46, (36 + f2 * 46) * (ad === "tabak" ? 0.56 : 1));
      c.strokeStyle = "#fff";
      c.lineWidth = 7;
      c.stroke();
      c.globalAlpha = 1;
      c.translate(16, 22 + Math.abs(Math.sin(t * 5)) * 12);
      c.rotate(-0.35);
      egri(c, [[-6, -2], [-5, -30], [0, -36], [5, -30], [6, -6], [22, -2], [26, 14], [20, 36], [-6, 36], [-20, 14], [-14, 6]], true, 0.35);
      boya(c, "#f8e3cf", 3);
      c.restore();
    }
    return V2;
  }
  function kalpCiz(c, r, renk = "#d35466") {
    c.beginPath();
    c.moveTo(0, r * 0.9);
    c.bezierCurveTo(-r * 1.6, -r * 0.2, -r * 0.8, -r * 1.2, 0, -r * 0.4);
    c.bezierCurveTo(r * 0.8, -r * 1.2, r * 1.6, -r * 0.2, 0, r * 0.9);
    boya(c, renk, 2.4);
    c.fillStyle = "rgba(255,255,255,.6)";
    elips(c, -r * 0.42, -r * 0.34, r * 0.2, r * 0.13, -0.6);
    c.fill();
  }
  function altinCiz(c, r) {
    elips(c, 0, 0, r);
    boya(c, rgrad(c, -r * 0.3, -r * 0.3, 1, r * 1.3, "#f3e8ac", "#ddb74f", "#bf8b2b"), r * 0.2);
    elips(c, 0, 0, r * 0.72);
    c.strokeStyle = "#ab7b24";
    c.lineWidth = r * 0.1;
    c.stroke();
    c.fillStyle = "#ab7b24";
    c.beginPath();
    c.arc(-r * 0.08, 0, r * 0.4, 0.7, 5.6);
    c.arc(r * 0.08, 0, r * 0.3, 5.3, 0.98, true);
    c.fill();
  }
  function pirilti(c, x, y, r) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const q = i % 2 ? r * 0.28 : r, a = i / 8 * TAU;
      c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    c.closePath();
    boya(c, "#f7f0ca", Math.max(1, r * 0.1));
    c.restore();
  }
  function unlem(c, x, y) {
    c.save();
    c.translate(x, y);
    c.rotate(0.16);
    egri(c, [[-9, -34], [9, -34], [4, 2], [-4, 2]], true, 0.25);
    boya(c, "#e6c558", 3.4);
    elips(c, 0, 14, 6.4);
    boya(c, "#e6c558", 3.4);
    c.restore();
  }
  function catal(c) {
    c.save();
    c.translate(0, 0);
    cizgi(c, [[0, 14], [0, 120]], INK, 12);
    cizgi(c, [[0, 14], [0, 120]], "#dde3e6", 7);
    c.restore();
  }
  function terlik(c) {
    egri(c, [[-9, -30], [8, -31], [14, -14], [10, 4], [13, 22], [5, 33], [-6, 32], [-12, 20], [-9, 2], [-14, -14]]);
    boya(c, "#5176a8", 2.4);
    egri(c, [[-6, -26], [6, -27], [10, -13], [7, 4], [9, 20], [3, 28], [-4, 27], [-8, 18], [-6, 2], [-10, -13]]);
    c.fillStyle = "#7297c7";
    c.fill();
    egri(c, [[-15, -16], [-6, -23], [7, -23], [15, -16], [12, 0], [0, 3], [-12, 0]]);
    boya(c, "#d56575", 2.4);
    cizgi(c, [[-10, -8], [0, -5], [10, -8]], "#f9d6db", 2.4);
    elips(c, 0, -14, 4);
    boya(c, "#ecce7d", 1.6);
  }

  // src/konusma.json
  var konusma_default = {
    k_fatma_merhaba0: 2.24,
    k_fatma_servis0: 1.49,
    k_fatma_servis1: 1.76,
    k_fatma_servis2: 1.15,
    k_fatma_yesene0: 1.69,
    k_fatma_yesene1: 1.22,
    k_fatma_don0: 1.76,
    k_fatma_don1: 1.34,
    k_fatma_yakala0: 1.85,
    k_fatma_yakala1: 1.51,
    k_fatma_tamam0: 1.6,
    k_fatma_tamam1: 1.4,
    k_fatma_eski0: 1.13,
    k_fatma_aferin0: 2.09,
    k_fatma_kus0: 0.99,
    k_fatma_doy0: 1.98,
    k_hatce_merhaba0: 2.2,
    k_hatce_servis0: 2.16,
    k_hatce_servis1: 1.59,
    k_hatce_servis2: 1.51,
    k_hatce_yesene0: 1.41,
    k_hatce_yesene1: 1.26,
    k_hatce_don0: 1.57,
    k_hatce_don1: 1.35,
    k_hatce_yakala0: 1.66,
    k_hatce_yakala1: 1.27,
    k_hatce_tamam0: 1.67,
    k_hatce_eski0: 1.14,
    k_hatce_aferin0: 1.34,
    k_hatce_kus0: 1.6,
    k_hatce_doy0: 2.07,
    k_nazife_merhaba0: 1.98,
    k_nazife_servis0: 1.51,
    k_nazife_servis1: 1.87,
    k_nazife_servis2: 1.02,
    k_nazife_yesene0: 1,
    k_nazife_yesene1: 1.34,
    k_nazife_don0: 1.36,
    k_nazife_don1: 1.19,
    k_nazife_yakala0: 1.5,
    k_nazife_yakala1: 1.15,
    k_nazife_tamam0: 1.61,
    k_nazife_eski0: 1.39,
    k_nazife_aferin0: 1.66,
    k_nazife_kus0: 1.65,
    k_nazife_doy0: 2.65,
    k_zekiye_merhaba0: 2.29,
    k_zekiye_servis0: 2.09,
    k_zekiye_servis1: 1.7,
    k_zekiye_servis2: 1.87,
    k_zekiye_yesene0: 1.37,
    k_zekiye_yesene1: 1.56,
    k_zekiye_don0: 1.75,
    k_zekiye_don1: 1.32,
    k_zekiye_yakala0: 1.87,
    k_zekiye_yakala1: 1.06,
    k_zekiye_tamam0: 1.58,
    k_zekiye_eski0: 1.31,
    k_zekiye_aferin0: 1.34,
    k_zekiye_kus0: 1.09,
    k_zekiye_doy0: 2.2,
    k_nevin_merhaba0: 2.53,
    k_nevin_servis0: 1.58,
    k_nevin_servis1: 1.37,
    k_nevin_servis2: 1.68,
    k_nevin_yesene0: 1.68,
    k_nevin_yesene1: 1.37,
    k_nevin_don0: 1.43,
    k_nevin_don1: 1.78,
    k_nevin_yakala0: 1.82,
    k_nevin_yakala1: 1.87,
    k_nevin_tamam0: 1.95,
    k_nevin_eski0: 1.65,
    k_nevin_aferin0: 1.82,
    k_nevin_kus0: 1.62,
    k_nevin_doy0: 1.99,
    k_dede_soda0: 2.33,
    k_dede_ittir0: 1.56,
    k_dede_ittir1: 1.11,
    k_dede_geri0: 1.73,
    k_komsu_gel0: 2.07,
    k_komsu_gel1: 1.61,
    k_komsu_git0: 1.78
  };

  // src/ses.js
  var EFEKT = ["ham0", "ham1", "ham2", "tabak", "kasik", "hapur", "yaprak", "dugme", "uyari", "yakala", "terlik", "sap", "telefon", "zil", "soda", "altin", "ogun", "odul", "doydu", "kustu", "sec", "elektrik", "isik", "miyav", "miyav2", "igren"];
  var DONGU = { muzik_menu: 29.52, muzik_oyun: 9 * 32 * 0.168 };
  var ctx;
  var ana;
  var muzikG;
  var efektG;
  var sozG;
  var olcer;
  var veri;
  var tampon = {};
  var bekleyen = {};
  var calan = null;
  var soz = null;
  var ses = {
    muzikAcik: true,
    sesAcik: true,
    hazir: false,
    baslat() {
      if (ctx) {
        if (ctx.state !== "running") ctx.resume();
        return;
      }
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ctx = new C({ latencyHint: "interactive" });
      ana = ctx.createDynamicsCompressor();
      ana.threshold.value = -10;
      ana.ratio.value = 4;
      ana.connect(ctx.destination);
      muzikG = ctx.createGain();
      efektG = ctx.createGain();
      sozG = ctx.createGain();
      olcer = ctx.createAnalyser();
      olcer.fftSize = 512;
      veri = new Uint8Array(512);
      muzikG.connect(ana);
      efektG.connect(ana);
      sozG.connect(olcer);
      olcer.connect(ana);
      this.ayar();
      ctx.resume();
      (async () => {
        await Promise.all(EFEKT.map((a) => yukle(a)));
        this.hazir = true;
        for (const k in konusma_default) await yukle(k);
      })();
      if (this.istenen) this.muzik(this.istenen, true);
    },
    ayar() {
      if (!ctx) return;
      const t = ctx.currentTime;
      [muzikG, efektG, sozG].forEach((g) => g.gain.cancelScheduledValues(t));
      muzikG.gain.setTargetAtTime(this.muzikAcik ? 0.34 : 0, t, 0.05);
      efektG.gain.setTargetAtTime(this.sesAcik ? 0.8 : 0, t, 0.02);
      sozG.gain.setTargetAtTime(this.sesAcik ? 1.5 : 0, t, 0.02);
    },
    async muzik(ad, zorla) {
      if (this.istenen === ad && !zorla) return;
      this.istenen = ad;
      if (!ctx) return;
      if (ad === "yok") {
        if (calan) {
          calan.g.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
          calan.s.stop(ctx.currentTime + 0.8);
          calan = null;
        }
        return;
      }
      const b = await yukle(ad);
      if (!b || this.istenen !== ad) return;
      const t = ctx.currentTime;
      if (calan) {
        calan.g.gain.setTargetAtTime(0, t, 0.18);
        calan.s.stop(t + 1);
      }
      const s2 = ctx.createBufferSource(), g = ctx.createGain();
      s2.buffer = b;
      s2.loop = true;
      s2.loopStart = 0.15;
      s2.loopEnd = 0.15 + DONGU[ad];
      g.gain.value = 0;
      g.gain.setTargetAtTime(1, t, 0.12);
      s2.connect(g).connect(muzikG);
      s2.start(t, 0.02);
      calan = { s: s2, g, ad };
    },
    tempo(k) {
      if (calan) calan.s.playbackRate.setTargetAtTime(k, ctx.currentTime, 0.4);
    },
    cal(ad, k = 1, hiz = 1, gec = 0) {
      window.__sesKayit?.(ad, k, hiz, gec);
      if (!ctx || !this.sesAcik || !tampon[ad]) return;
      const s2 = ctx.createBufferSource(), g = ctx.createGain();
      s2.buffer = tampon[ad];
      s2.playbackRate.value = hiz * (0.97 + Math.random() * 0.06);
      g.gain.value = k;
      s2.connect(g).connect(efektG);
      s2.start(ctx.currentTime + gec);
      return s2;
    },
    // Replik: ses dosyası varsa çalar, süresini döndürür; yoksa 0
    konus(ad, zorla = true) {
      if (window.__sesKayit && "k_" + ad in konusma_default) {
        window.__sesKayit("k_" + ad, 1.6, 1, 0);
        return konusma_default["k_" + ad];
      }
      const b = tampon["k_" + ad];
      if (!ctx || !b || !this.sesAcik) return 0;
      if (soz && !zorla) return 0;
      if (soz) try {
        soz.stop();
      } catch {
      }
      const s2 = soz = ctx.createBufferSource();
      s2.buffer = b;
      s2.connect(sozG);
      s2.start();
      const t = ctx.currentTime;
      if (this.muzikAcik) {
        muzikG.gain.cancelScheduledValues(t);
        muzikG.gain.setTargetAtTime(0.17, t, 0.06);
        muzikG.gain.setTargetAtTime(0.34, t + b.duration, 0.25);
      }
      s2.onended = () => {
        if (soz === s2) soz = null;
      };
      return b.duration;
    },
    sus() {
      if (soz) try {
        soz.stop();
      } catch {
      }
      soz = null;
    },
    agiz() {
      if (!soz || !olcer) return -1;
      olcer.getByteTimeDomainData(veri);
      let m = 0;
      for (let i = 0; i < 512; i += 4) m = Math.max(m, Math.abs(veri[i] - 128));
      return Math.min(1, m / 46);
    },
    onYukle() {
      if (window.__sesPaket) ["sesler", "sozler"].forEach((d) => paketAl(d).catch(() => {
      }));
    },
    var: (ad) => "k_" + ad in konusma_default,
    duraklat(d) {
      if (ctx) d ? ctx.suspend() : ctx.resume();
    }
  };
  function yukle(ad) {
    if (tampon[ad]) return Promise.resolve(tampon[ad]);
    return bekleyen[ad] ||= (window.__sesPaket ? paketten(ad) : fetch(`ses/${ad}.mp3`).then((r) => {
      if (!r.ok) throw 0;
      return r.arrayBuffer();
    })).then((b) => new Promise((o, h) => ctx.decodeAudioData(b, o, h))).then((b) => tampon[ad] = b).catch(() => {
      delete bekleyen[ad];
    });
  }
  var paketler = {};
  var paketAl = (d) => paketler[d] ||= fetch(`${d}.json`).then((r) => {
    if (!r.ok) throw 0;
    return r.json();
  }).catch((e) => {
    delete paketler[d];
    throw e;
  });
  async function paketten(ad) {
    const d = ad.startsWith("k_") ? "sozler" : "sesler";
    const J = await paketAl(d);
    const b = atob(J[ad]), u2 = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u2[i] = b.charCodeAt(i);
    return u2.buffer;
  }

  // src/kimlik.json
  var kimlik_default = {
    NOT: "TEST true iken Google'in deneme reklamlari cikar. Yayindan once kendi AdMob kimliklerini yazip TEST'i false yap.",
    TEST: false,
    ios: {
      uygulama: "ca-app-pub-2425558806320992~6700728880",
      odullu: "ca-app-pub-2425558806320992/7993629254",
      gecis: "ca-app-pub-2425558806320992/5579393915"
    },
    android: {
      uygulama: "",
      odullu: "",
      gecis: ""
    }
  };

  // src/ayar.js
  var REKLAM = {
    ...kimlik_default,
    deneme: {
      ios: { odullu: "ca-app-pub-3940256099942544/1712485313", gecis: "ca-app-pub-3940256099942544/4411468910" },
      android: { odullu: "ca-app-pub-3940256099942544/5224354917", gecis: "ca-app-pub-3940256099942544/1033173712" }
    }
  };
  var SURUM = "1.0";
  var GIZLILIK = "https://zumergurlen.github.io/yeter-babaanne/gizlilik.html";
  var WEB = "https://zumergurlen.github.io/yeter-babaanne/";
  var MAGAZA = { ios: "", android: "" };

  // src/yerel.js
  init_dist();

  // node_modules/@capacitor-community/admob/dist/esm/index.js
  init_dist();

  // node_modules/@capacitor-community/admob/dist/esm/native-ads/native-ad-feed.js
  init_dist();

  // node_modules/@capacitor-community/admob/dist/esm/native-ads/native-ad-template.enum.js
  var NativeAdTemplate;
  (function(NativeAdTemplate2) {
    NativeAdTemplate2["Small"] = "small";
    NativeAdTemplate2["Medium"] = "medium";
  })(NativeAdTemplate || (NativeAdTemplate = {}));

  // node_modules/@capacitor-community/admob/dist/esm/native-ads/native-ad-feed.js
  var bridge;
  var configureNativeAdBridge = (adMobBridge) => {
    bridge = adMobBridge;
  };

  // node_modules/@capacitor-community/admob/dist/esm/definitions.js
  var MaxAdContentRating;
  (function(MaxAdContentRating2) {
    MaxAdContentRating2["General"] = "General";
    MaxAdContentRating2["ParentalGuidance"] = "ParentalGuidance";
    MaxAdContentRating2["Teen"] = "Teen";
    MaxAdContentRating2["MatureAudience"] = "MatureAudience";
  })(MaxAdContentRating || (MaxAdContentRating = {}));

  // node_modules/@capacitor-community/admob/dist/esm/banner/banner-ad-plugin-events.enum.js
  var BannerAdPluginEvents;
  (function(BannerAdPluginEvents2) {
    BannerAdPluginEvents2["SizeChanged"] = "bannerAdSizeChanged";
    BannerAdPluginEvents2["Loaded"] = "bannerAdLoaded";
    BannerAdPluginEvents2["FailedToLoad"] = "bannerAdFailedToLoad";
    BannerAdPluginEvents2["Opened"] = "bannerAdOpened";
    BannerAdPluginEvents2["Closed"] = "bannerAdClosed";
    BannerAdPluginEvents2["AdImpression"] = "bannerAdImpression";
    BannerAdPluginEvents2["AdPaid"] = "bannerAdPaid";
  })(BannerAdPluginEvents || (BannerAdPluginEvents = {}));

  // node_modules/@capacitor-community/admob/dist/esm/banner/banner-ad-position.enum.js
  var BannerAdPosition;
  (function(BannerAdPosition2) {
    BannerAdPosition2["TOP_CENTER"] = "TOP_CENTER";
    BannerAdPosition2["CENTER"] = "CENTER";
    BannerAdPosition2["BOTTOM_CENTER"] = "BOTTOM_CENTER";
  })(BannerAdPosition || (BannerAdPosition = {}));

  // node_modules/@capacitor-community/admob/dist/esm/banner/banner-ad-size.enum.js
  var BannerAdSize;
  (function(BannerAdSize2) {
    BannerAdSize2["BANNER"] = "BANNER";
    BannerAdSize2["FULL_BANNER"] = "FULL_BANNER";
    BannerAdSize2["LARGE_BANNER"] = "LARGE_BANNER";
    BannerAdSize2["MEDIUM_RECTANGLE"] = "MEDIUM_RECTANGLE";
    BannerAdSize2["LEADERBOARD"] = "LEADERBOARD";
    BannerAdSize2["ADAPTIVE_BANNER"] = "ADAPTIVE_BANNER";
    BannerAdSize2["SMART_BANNER"] = "SMART_BANNER";
  })(BannerAdSize || (BannerAdSize = {}));

  // node_modules/@capacitor-community/admob/dist/esm/interstitial/interstitial-ad-plugin-events.enum.js
  var InterstitialAdPluginEvents;
  (function(InterstitialAdPluginEvents2) {
    InterstitialAdPluginEvents2["Loaded"] = "interstitialAdLoaded";
    InterstitialAdPluginEvents2["FailedToLoad"] = "interstitialAdFailedToLoad";
    InterstitialAdPluginEvents2["Showed"] = "interstitialAdShowed";
    InterstitialAdPluginEvents2["FailedToShow"] = "interstitialAdFailedToShow";
    InterstitialAdPluginEvents2["Dismissed"] = "interstitialAdDismissed";
    InterstitialAdPluginEvents2["AdImpression"] = "interstitialAdImpression";
  })(InterstitialAdPluginEvents || (InterstitialAdPluginEvents = {}));

  // node_modules/@capacitor-community/admob/dist/esm/reward-interstitial/reward-interstitial-ad-plugin-events.enum.js
  var RewardInterstitialAdPluginEvents;
  (function(RewardInterstitialAdPluginEvents2) {
    RewardInterstitialAdPluginEvents2["Loaded"] = "onRewardedInterstitialAdLoaded";
    RewardInterstitialAdPluginEvents2["FailedToLoad"] = "onRewardedInterstitialAdFailedToLoad";
    RewardInterstitialAdPluginEvents2["Showed"] = "onRewardedInterstitialAdShowed";
    RewardInterstitialAdPluginEvents2["FailedToShow"] = "onRewardedInterstitialAdFailedToShow";
    RewardInterstitialAdPluginEvents2["Dismissed"] = "onRewardedInterstitialAdDismissed";
    RewardInterstitialAdPluginEvents2["Rewarded"] = "onRewardedInterstitialAdReward";
    RewardInterstitialAdPluginEvents2["AdImpression"] = "onRewardedInterstitialAdImpression";
  })(RewardInterstitialAdPluginEvents || (RewardInterstitialAdPluginEvents = {}));

  // node_modules/@capacitor-community/admob/dist/esm/reward/reward-ad-plugin-events.enum.js
  var RewardAdPluginEvents;
  (function(RewardAdPluginEvents2) {
    RewardAdPluginEvents2["adClicked"] = "onRewardedVideoAdClicked";
    RewardAdPluginEvents2["Loaded"] = "onRewardedVideoAdLoaded";
    RewardAdPluginEvents2["FailedToLoad"] = "onRewardedVideoAdFailedToLoad";
    RewardAdPluginEvents2["Showed"] = "onRewardedVideoAdShowed";
    RewardAdPluginEvents2["FailedToShow"] = "onRewardedVideoAdFailedToShow";
    RewardAdPluginEvents2["Dismissed"] = "onRewardedVideoAdDismissed";
    RewardAdPluginEvents2["Rewarded"] = "onRewardedVideoAdReward";
    RewardAdPluginEvents2["AdImpression"] = "onRewardedVideoAdImpression";
  })(RewardAdPluginEvents || (RewardAdPluginEvents = {}));

  // node_modules/@capacitor-community/admob/dist/esm/consent/index.js
  init_consent_status_enum();

  // node_modules/@capacitor-community/admob/dist/esm/consent/consent-debug-geography.enum.js
  var AdmobConsentDebugGeography;
  (function(AdmobConsentDebugGeography2) {
    AdmobConsentDebugGeography2[AdmobConsentDebugGeography2["DISABLED"] = 0] = "DISABLED";
    AdmobConsentDebugGeography2[AdmobConsentDebugGeography2["EEA"] = 1] = "EEA";
    AdmobConsentDebugGeography2[AdmobConsentDebugGeography2["NOT_EEA"] = 2] = "NOT_EEA";
    AdmobConsentDebugGeography2[AdmobConsentDebugGeography2["US"] = 3] = "US";
    AdmobConsentDebugGeography2[AdmobConsentDebugGeography2["OTHER"] = 4] = "OTHER";
  })(AdmobConsentDebugGeography || (AdmobConsentDebugGeography = {}));

  // node_modules/@capacitor-community/admob/dist/esm/shared/ad-mob-revenue-data.interface.js
  var AdValuePrecision;
  (function(AdValuePrecision2) {
    AdValuePrecision2[AdValuePrecision2["Unknown"] = 0] = "Unknown";
    AdValuePrecision2[AdValuePrecision2["Estimated"] = 1] = "Estimated";
    AdValuePrecision2[AdValuePrecision2["PublisherProvided"] = 2] = "PublisherProvided";
    AdValuePrecision2[AdValuePrecision2["Precise"] = 3] = "Precise";
  })(AdValuePrecision || (AdValuePrecision = {}));

  // node_modules/@capacitor-community/admob/dist/esm/app-open/app-open-ad-plugin-events.enum.js
  var AppOpenAdPluginEvents;
  (function(AppOpenAdPluginEvents2) {
    AppOpenAdPluginEvents2["Loaded"] = "appOpenAdLoaded";
    AppOpenAdPluginEvents2["FailedToLoad"] = "appOpenAdFailedToLoad";
    AppOpenAdPluginEvents2["Opened"] = "appOpenAdOpened";
    AppOpenAdPluginEvents2["Closed"] = "appOpenAdClosed";
    AppOpenAdPluginEvents2["FailedToShow"] = "appOpenAdFailedToShow";
    AppOpenAdPluginEvents2["AdImpression"] = "appOpenAdImpression";
  })(AppOpenAdPluginEvents || (AppOpenAdPluginEvents = {}));

  // node_modules/@capacitor-community/admob/dist/esm/native-ads/native-ad-plugin-events.enum.js
  var NativeAdPluginEvents;
  (function(NativeAdPluginEvents2) {
    NativeAdPluginEvents2["Loaded"] = "nativeAdLoaded";
    NativeAdPluginEvents2["FailedToLoad"] = "nativeAdFailedToLoad";
    NativeAdPluginEvents2["Clicked"] = "nativeAdClicked";
    NativeAdPluginEvents2["AdImpression"] = "nativeAdImpression";
    NativeAdPluginEvents2["Opened"] = "nativeAdOpened";
    NativeAdPluginEvents2["Closed"] = "nativeAdClosed";
    NativeAdPluginEvents2["AdPaid"] = "nativeAdPaid";
  })(NativeAdPluginEvents || (NativeAdPluginEvents = {}));

  // node_modules/@capacitor-community/admob/dist/esm/index.js
  var nativeAdBridge = registerPlugin("AdMob", {
    web: () => Promise.resolve().then(() => (init_web(), web_exports)).then((m) => new m.AdMobWeb())
  });
  var AdMob = nativeAdBridge;
  configureNativeAdBridge(nativeAdBridge);

  // node_modules/@capacitor/haptics/dist/esm/index.js
  init_dist();
  init_definitions();
  var Haptics = registerPlugin("Haptics", {
    web: () => Promise.resolve().then(() => (init_web2(), web_exports2)).then((m) => new m.HapticsWeb())
  });

  // node_modules/@capacitor/share/dist/esm/index.js
  init_dist();
  var Share = registerPlugin("Share", {
    web: () => Promise.resolve().then(() => (init_web3(), web_exports3)).then((m) => new m.ShareWeb())
  });

  // node_modules/@capacitor/filesystem/dist/esm/index.js
  init_dist();

  // node_modules/@capacitor/synapse/dist/synapse.mjs
  function s(t) {
    t.CapacitorUtils.Synapse = new Proxy(
      {},
      {
        get(e, n) {
          return new Proxy({}, {
            get(w, o) {
              return (c, p, r) => {
                const i = t.Capacitor.Plugins[n];
                if (i === void 0) {
                  r(new Error(`Capacitor plugin ${n} not found`));
                  return;
                }
                if (typeof i[o] != "function") {
                  r(new Error(`Method ${o} not found in Capacitor plugin ${n}`));
                  return;
                }
                (async () => {
                  try {
                    const a = await i[o](c);
                    p(a);
                  } catch (a) {
                    r(a);
                  }
                })();
              };
            }
          });
        }
      }
    );
  }
  function u(t) {
    t.CapacitorUtils.Synapse = new Proxy(
      {},
      {
        get(e, n) {
          return t.cordova.plugins[n];
        }
      }
    );
  }
  function f(t = false) {
    typeof window > "u" || (window.CapacitorUtils = window.CapacitorUtils || {}, window.Capacitor !== void 0 && !t ? s(window) : window.cordova !== void 0 && u(window));
  }

  // node_modules/@capacitor/filesystem/dist/esm/index.js
  init_definitions2();
  var Filesystem = registerPlugin("Filesystem", {
    web: () => Promise.resolve().then(() => (init_web4(), web_exports4)).then((m) => new m.FilesystemWeb())
  });
  f();

  // node_modules/@capacitor/preferences/dist/esm/index.js
  init_dist();
  var Preferences = registerPlugin("Preferences", {
    web: () => Promise.resolve().then(() => (init_web5(), web_exports5)).then((m) => new m.PreferencesWeb())
  });

  // node_modules/@capacitor/app/dist/esm/index.js
  init_dist();
  var App = registerPlugin("App", {
    web: () => Promise.resolve().then(() => (init_web6(), web_exports6)).then((m) => new m.AppWeb())
  });

  // node_modules/@capacitor/splash-screen/dist/esm/index.js
  init_dist();
  var SplashScreen = registerPlugin("SplashScreen", {
    web: () => Promise.resolve().then(() => (init_web7(), web_exports7)).then((m) => new m.SplashScreenWeb())
  });

  // src/yerel.js
  var yerel = Capacitor.isNativePlatform();
  var os = Capacitor.getPlatform();
  var P2 = yerel ? { AdMob, Haptics, Share, Filesystem, Preferences, SplashScreen, App } : {};

  // src/reklam.js
  var hazir = false;
  var sonGecis = 0;
  var gecisVar = false;
  var kimlik = (t) => (REKLAM.TEST ? REKLAM.deneme : REKLAM)[os]?.[t];
  var reklam = {
    yerel,
    var: () => yerel && hazir,
    async basla() {
      if (!yerel || !P2.AdMob) return;
      try {
        if (os === "ios") {
          const d = await P2.AdMob.trackingAuthorizationStatus();
          if (d.status === "notDetermined") await P2.AdMob.requestTrackingAuthorization();
        }
        try {
          const r = await P2.AdMob.requestConsentInfo();
          if (r.isConsentFormAvailable && r.status === "REQUIRED") await P2.AdMob.showConsentForm();
        } catch {
        }
        await P2.AdMob.initialize({ initializeForTesting: REKLAM.TEST });
        hazir = true;
      } catch (e) {
        console.warn("reklam", e);
      }
    },
    // Ödüllü reklam: izlendiyse true. Reklam yoksa oyuncuyu cezalandırma, ödülü ver.
    async odullu() {
      if (!yerel || !hazir || !kimlik("odullu")) return true;
      let odul = false, bitir;
      const L = [], kapandi = new Promise((o) => {
        bitir = o;
      }), sure = (p, ms) => Promise.race([p, new Promise((_, h) => setTimeout(() => h(new Error("zaman")), ms))]);
      try {
        L.push(await P2.AdMob.addListener("onRewardedVideoAdReward", () => {
          odul = true;
        }));
        L.push(await P2.AdMob.addListener("onRewardedVideoAdDismissed", () => setTimeout(bitir, 250)));
        L.push(await P2.AdMob.addListener("onRewardedVideoAdFailedToShow", () => {
          odul = true;
          bitir();
        }));
        await sure(P2.AdMob.prepareRewardVideoAd({ adId: kimlik("odullu"), isTesting: REKLAM.TEST }), 9e3);
        P2.AdMob.showRewardVideoAd().catch(() => {
          odul = true;
          bitir();
        });
        await kapandi;
      } catch {
        odul = true;
      } finally {
        L.forEach((l) => l?.remove?.());
      }
      return odul;
    },
    acilisiKapat() {
      P2.SplashScreen?.hide?.().catch(() => {
      });
    },
    // Geçiş reklamı oyun sırasında hazırlanır, yalnız sonuç ekranı açılırken gösterilir (oyunun ortasında asla)
    async gecisHazirla(n) {
      if (!yerel || !hazir || n < 3 || (n + 1) % 3 || gecisVar || !kimlik("gecis")) return;
      try {
        await P2.AdMob.prepareInterstitial({ adId: kimlik("gecis"), isTesting: REKLAM.TEST });
        gecisVar = true;
      } catch {
      }
    },
    async gecis() {
      if (!gecisVar || Date.now() - sonGecis < 1e5) return;
      gecisVar = false;
      sonGecis = Date.now();
      try {
        await P2.AdMob.showInterstitial();
      } catch {
      }
    },
    geriTusu(f2) {
      P2.App?.addListener("backButton", () => {
        if (!f2()) P2.App.minimizeApp();
      });
    },
    arkaPlan(f2) {
      P2.App?.addListener("appStateChange", (d) => f2(!d.isActive));
    },
    titre(tip = "LIGHT") {
      if (yerel) P2.Haptics?.impact?.({ style: tip }).catch(() => {
      });
      else navigator.vibrate?.(tip === "HEAVY" ? 40 : 10);
    },
    async paylas(blob, metin) {
      if (yerel && P2.Share && P2.Filesystem) {
        const b = await new Promise((o) => {
          const r = new FileReader();
          r.onload = () => o(r.result.split(",")[1]);
          r.readAsDataURL(blob);
        });
        const f2 = await P2.Filesystem.writeFile({ path: "yeter-babaanne.png", data: b, directory: "CACHE" });
        try {
          await P2.Share.share({ text: metin, files: [f2.uri] });
        } catch {
        }
        return true;
      }
      const d = new File([blob], "yeter-babaanne.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [d] })) {
        try {
          await navigator.share({ files: [d], text: metin });
          return true;
        } catch (e) {
          if (e.name === "AbortError") return true;
        }
      }
      return false;
    },
    async yedekle(s2) {
      try {
        await P2.Preferences?.set({ key: "kayit", value: s2 });
      } catch {
      }
    },
    async yedek() {
      try {
        return (await P2.Preferences?.get({ key: "kayit" }))?.value;
      } catch {
      }
    }
  };

  // src/kayit.js
  var AD = "yeterbabaanne.v1";
  var bos = () => ({ altin: 0, tip: "fatma", acik: ["fatma"], guc: {}, kedi: "tekir", kediler: ["tekir"], ortu: "kiraz", ortuler: ["kiraz"], rekor: {}, oyun: 0, toplam: 0, ders: 0, gorev: [], gorevSira: 0, harclik: { gun: "", seri: 0 }, muzik: 1, ses: 1, titre: 1 });
  var K = bos();
  async function yukle2() {
    let s2;
    try {
      s2 = localStorage.getItem(AD);
    } catch {
    }
    if (!s2) s2 = await reklam.yedek();
    if (s2) try {
      K = denetle({ ...bos(), ...JSON.parse(s2) });
    } catch {
      K = bos();
    }
    while (K.gorev.length < 3) yeniGorev(K.gorev.length);
    kaydet();
  }
  function denetle(k) {
    const b = bos(), say = (v) => Number.isFinite(+v) && +v > 0 ? +v : 0, liste = (L, D3, ilk) => [.../* @__PURE__ */ new Set([ilk, ...(Array.isArray(L) ? L : []).filter((i) => D3.some((d) => d.id === i))])];
    k.altin = say(k.altin);
    k.oyun = say(k.oyun);
    k.toplam = say(k.toplam);
    k.gorevSira = say(k.gorevSira) | 0;
    k.acik = liste(k.acik, BABAANNE, "fatma");
    k.kediler = liste(k.kediler, KEDILER, "tekir");
    k.ortuler = liste(k.ortuler, ORTULER, "kiraz");
    if (!k.acik.includes(k.tip)) k.tip = "fatma";
    if (!KEDILER.some((d) => d.id === k.kedi)) k.kedi = "tekir";
    if (!ORTULER.some((d) => d.id === k.ortu)) k.ortu = "kiraz";
    const g = {};
    for (const c of CEYIZ) g[c.id] = Math.min(c.fiyat.length, say(k.guc?.[c.id]) | 0);
    k.guc = g;
    const r = {};
    for (const t of BABAANNE) if (say(k.rekor?.[t.id])) r[t.id] = say(k.rekor[t.id]) | 0;
    k.rekor = r;
    k.gorev = (Array.isArray(k.gorev) ? k.gorev : []).filter((x) => x && GOREV.some((y) => y.id === x.id) && x.k >= 0 && x.k <= 3).map((x) => ({ id: x.id, k: x.k | 0, n: say(x.n) })).slice(0, 3);
    if (!k.harclik || typeof k.harclik.gun !== "string") k.harclik = b.harclik;
    k.harclik.seri = say(k.harclik.seri) | 0;
    return k;
  }
  function kaydet() {
    const s2 = JSON.stringify(K);
    try {
      localStorage.setItem(AD, s2);
    } catch {
    }
    reklam.yedekle(s2);
  }
  function yeniGorev(i) {
    let g, d = 0;
    do {
      g = GOREV[K.gorevSira++ % GOREV.length];
    } while (K.gorev.some((x, j) => j !== i && x && x.id === g.id) && d++ < 9);
    K.gorev[i] = { id: g.id, k: Math.min(3, (K.gorevSira - 1) / GOREV.length | 0), n: 0 };
  }
  var gorevBilgi = (g) => {
    const G = GOREV.find((x) => x.id === g.id);
    return { ad: G.y(G.h[g.k]), hedef: G.h[g.k], odul: G.o[g.k], n: Math.min(g.n, G.h[g.k]), bitti: g.n >= G.h[g.k], tur: G.tur };
  };
  function gorevIsle(s2) {
    const v = { enTabak: s2.tabak, tabak: s2.tabak, temiz: s2.enTemiz || 0, kedi: s2.say.kedi, saksi: s2.say.saksi, bahane: s2.say.bahane, ye: s2.say.ye, soda: s2.say.soda, numara: s2.say.numara };
    let yeni = 0;
    for (const g of K.gorev) {
      const b = gorevBilgi(g), once = b.bitti;
      g.n = b.tur === "enTabak" || b.tur === "temiz" ? Math.max(g.n, v[b.tur]) : g.n + (v[b.tur] || 0);
      if (!once && gorevBilgi(g).bitti) yeni++;
    }
    return yeni;
  }
  function gorevAl(i) {
    const b = gorevBilgi(K.gorev[i]);
    if (!b.bitti) return 0;
    K.altin += b.odul;
    yeniGorev(i);
    kaydet();
    return b.odul;
  }
  var gunStr = (d = /* @__PURE__ */ new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  var harclikVar = () => K.harclik.gun !== gunStr();
  var harclikSira = () => {
    const d = /* @__PURE__ */ new Date();
    d.setDate(d.getDate() - 1);
    return K.harclik.gun === gunStr(d) || K.harclik.gun === gunStr() ? K.harclik.seri : 0;
  };
  function harclikAl() {
    if (!harclikVar()) return 0;
    const i = harclikSira() % 7, m = HARCLIK[i];
    K.harclik = { gun: gunStr(), seri: harclikSira() + 1 };
    K.altin += m;
    kaydet();
    return m;
  }

  // src/susler.js
  function kavisYazi(c, m, x, y, b, kavis, ciz) {
    c.font = `${b}px Shrikhand`;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    const w = [...m].map((h) => c.measureText(h).width * 0.985), T = w.reduce((a, k) => a + k, 0);
    let u2 = -T / 2;
    [...m].forEach((h, i) => {
      const o = u2 + w[i] / 2, q = o / T;
      c.save();
      c.translate(x + o, y + q * q * 4 * kavis);
      c.rotate(q * kavis * 4 / T * 2);
      ciz(h, i);
      c.restore();
      u2 += w[i];
    });
  }
  function logoCiz(c, x, y, k = 1) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.rotate(-0.045);
    c.lineJoin = "round";
    const kat = (f2) => {
      kavisYazi(c, "Yeter", -34, -22, 86, -9, f2(1));
      kavisYazi(c, "Babaanne!", 0, 56, 74, 13, f2(2));
    };
    c.save();
    c.translate(0, 9);
    kat(() => (h) => {
      c.strokeStyle = INK;
      c.lineWidth = 27;
      c.strokeText(h, 0, 0);
    });
    c.restore();
    kat(() => (h) => {
      c.strokeStyle = INK;
      c.lineWidth = 25;
      c.strokeText(h, 0, 0);
    });
    kat(() => (h) => {
      c.strokeStyle = "#fefcf7";
      c.lineWidth = 15;
      c.strokeText(h, 0, 0);
    });
    kat((n) => (h) => {
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.strokeText(h, 0, 0);
      c.fillStyle = n === 1 ? grad(c, -62, 6, "#e8cb73", "#d7a349") : grad(c, -56, 6, "#dd6b79", "#b83245");
      c.fillText(h, 0, 0);
    });
    kat(() => (h) => {
      c.save();
      c.beginPath();
      c.rect(-60, -80, 120, 42);
      c.clip();
      c.fillStyle = "rgba(255,255,255,.28)";
      c.fillText(h, 0, 0);
      c.restore();
    });
    c.save();
    c.translate(122, -28);
    c.rotate(0.42);
    c.scale(0.82, 0.82);
    kepce(c, 0, 0, 0);
    c.restore();
    c.restore();
  }
  function kasnakCiz(c, x, y, r, sayi, alt) {
    c.save();
    c.translate(x, y);
    c.lineJoin = c.lineCap = "round";
    elips(c, 0, r * 0.07, r * 1.02);
    c.fillStyle = "rgba(40,8,24,.32)";
    c.fill();
    for (const i of [-1, 1]) {
      kutu(c, i * r * 0.06 - r * 0.035, -r * 1.17, r * 0.07, r * 0.2, 3);
      boya(c, "#c9ae69", 2.4);
    }
    elips(c, r * 0.14, -r * 1.1, r * 0.06);
    boya(c, "#ddc57d", 2.4);
    elips(c, 0, 0, r);
    boya(c, grad(c, -r, r, "#d6b587", "#ae824e"), 3.4);
    elips(c, 0, 0, r * 0.91);
    boya(c, desen(c, "keten", 9, 9, (q, w, h) => {
      q.fillStyle = "#f8f3e7";
      q.fillRect(0, 0, w, h);
      q.fillStyle = "#eae1ce";
      q.fillRect(0, 0, w, 1.6);
      q.fillRect(0, 0, 1.6, h);
    }), 3);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU, u2 = Math.cos(a) * r * 0.77, v = Math.sin(a) * r * 0.77;
      if (i % 2) {
        yaprak(c, u2, v, r * 0.13, a + 1.4, "#578153");
        yaprak(c, u2, v, r * 0.13, a + 4.5, "#578153");
      } else cicek(c, u2, v, r * 0.085, i % 4 ? "#5379ad" : "#c34a59", "#debd61", 5, a);
    }
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    const b = r * (String(sayi).length > 2 ? 0.62 : 0.8);
    c.font = `${b}px Shrikhand`;
    c.lineWidth = r * 0.1;
    c.strokeStyle = "#f8f3e7";
    c.strokeText(sayi, 0, b * 0.28);
    c.fillStyle = "#b83245";
    c.fillText(sayi, 0, b * 0.28);
    c.setLineDash([r * 0.035, r * 0.03]);
    c.lineWidth = r * 0.018;
    c.strokeStyle = "#f4bec5";
    c.strokeText(sayi, 0, b * 0.28);
    c.setLineDash([]);
    c.font = `800 ${r * 0.15}px "Baloo 2"`;
    c.fillStyle = "#355445";
    c.fillText(alt, 0, r * 0.47);
    c.restore();
  }
  function simge(ad, b = 64, secim) {
    const [cv, c] = yeniTuval(b, b, 3);
    c.translate(b / 2, b / 2);
    const k = b / 64;
    c.scale(k, k);
    const S = {
      kedi: () => {
        c.translate(0, 17);
        c.scale(0.62, 0.62);
        c.beginPath();
        c.rect(-60, -90, 120, 96);
        c.clip();
        kediCiz(c, { tur: secim || "tekir", t: 1, hal: "bekle", istah: 1, gozx: 0, gozy: 0 });
      },
      saksi: () => {
        c.translate(0, 27);
        c.scale(0.56, 0.56);
        saksiCiz(c, { t: 1, dolu: 0.1, tip: "fatma" });
      },
      soda: () => {
        c.translate(0, 14);
        sodaCiz(c, 0, 0, 0.1, 0.82);
      },
      altin: () => altinCiz(c, 25),
      kalp: () => {
        kalpCiz(c, 22);
      },
      ye: () => {
        c.rotate(0.5);
        cizgi(c, [[0, 2], [0, 25]], INK, 11);
        cizgi(c, [[0, 2], [0, 25]], "#e6ebed", 6);
        egri(c, [[-13, -27], [-13, -10], [0, 3], [13, -10], [13, -27]], false, 0.4);
        c.strokeStyle = INK;
        c.lineWidth = 11;
        c.stroke();
        cizgi(c, [[0, -27], [0, 3]], INK, 11);
        egri(c, [[-13, -27], [-13, -10], [0, 3], [13, -10], [13, -27]], false, 0.4);
        c.strokeStyle = "#e6ebed";
        c.lineWidth = 6;
        c.stroke();
        cizgi(c, [[0, -27], [0, 3]], "#e6ebed", 6);
      },
      bahane: () => {
        egri(c, [[-27, -8], [-18, -23], [6, -25], [26, -14], [27, 4], [14, 17], [-4, 17], [-19, 27], [-17, 14], [-26, 5]], true, 0.5);
        boya(c, "#fefcf7", 3.4);
        for (const x of [-12, 0, 12]) {
          elips(c, x, -4, 3.6);
          c.fillStyle = "#b83245";
          c.fill();
        }
      },
      mide: () => {
        egri(c, [[-4, -28], [6, -28], [8, -14], [24, -4], [23, 14], [8, 25], [-12, 22], [-23, 12], [-16, 6], [-4, 12], [6, 6], [2, -4], [-5, -12]], true, 0.45);
        boya(c, rgrad(c, 4, 4, 3, 32, "#f3bfb4", "#d57e72"), 3);
      },
      lastik: () => {
        egri(c, [[-22, -24], [22, -24], [25, 26], [5, 26], [0, 0], [-5, 26], [-25, 26]], true, 0.12);
        boya(c, "#5479aa", 3);
        c.fillStyle = "#fff";
        c.fillRect(-23, -8, 4, 32);
        c.fillRect(19, -8, 4, 32);
        kutu(c, -24, -27, 48, 11, 4);
        boya(c, "#9cbadf", 2.8);
        for (let i = -4; i < 5; i++) cizgi(c, [[i * 5, -25], [i * 5, -18]], INK + "88", 1.6);
      },
      yanak: () => {
        elips(c, 0, 2, 25, 23);
        boya(c, "#f5d9c2", 3);
        for (const i of [-1, 1]) {
          elips(c, i * 9, -3, 3, 4);
          c.fillStyle = INK;
          c.fill();
          elips(c, i * 16, 8, 7.4, 6);
          c.fillStyle = "#ee9c97";
          c.fill();
        }
        cizgi(c, [[-6, 9], [0, 13], [6, 9]], INK, 2.8);
        egri(c, [[-10, -19], [0, -27], [10, -19]], true);
        boya(c, "#523728", 2.4);
      },
      gorev: () => {
        kutu(c, -21, -24, 42, 50, 6);
        boya(c, "#fdf9f2", 3);
        kutu(c, -11, -29, 22, 11, 4);
        boya(c, "#d2ac55", 2.6);
        for (const y of [-8, 5, 18]) {
          cizgi(c, [[-14, y], [-11, y + 3], [-6, y - 4]], "#4f8958", 3);
          cizgi(c, [[1, y], [14, y]], INK, 2.8);
        }
      },
      sandik: () => {
        kutu(c, -27, -6, 54, 30, 4);
        boya(c, "#a26d42", 3);
        egri(c, [[-28, -6], [-25, -22], [0, -27], [25, -22], [28, -6]], true, 0.3);
        boya(c, "#bb8c61", 3);
        kutu(c, -7, -11, 14, 15, 3);
        boya(c, "#ddc57d", 2.4);
        cicek(c, -17, 9, 7, "#c34a59", "#debd61");
        cicek(c, 17, 9, 7, "#5379ad", "#debd61");
      },
      babaanne: () => {
        c.translate(0, 31);
        c.scale(0.4, 0.4);
        babaanneCiz(c, { tip: secim || "fatma", yaw: 0, ifade: "sevecen", t: 1, poz: "dua", gozx: 0, gozy: 0.1 });
      },
      ayar: () => {
        c.beginPath();
        for (let i = 0; i < 16; i++) {
          const r = (i + 1 >> 1) % 2 ? 20 : 27, a = i / 16 * TAU + 0.2;
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.closePath();
        boya(c, "#d1d8dc", 3);
        elips(c, 0, 0, 9);
        boya(c, "#fefcf7", 3);
      },
      harclik: () => {
        c.rotate(-0.12);
        kutu(c, -27, -15, 54, 32, 4);
        boya(c, "#87b08f", 3);
        kutu(c, -21, -9, 42, 20, 3);
        c.strokeStyle = "#477252";
        c.lineWidth = 2.2;
        c.stroke();
        c.save();
        c.translate(0, 1);
        altinCiz(c, 12);
        c.restore();
      }
    };
    c.lineJoin = c.lineCap = "round";
    S[ad]?.();
    return cv;
  }

  // src/main.js
  var $ = (s2) => document.querySelector(s2);
  var $$ = (s2) => [...document.querySelectorAll(s2)];
  var goster = (s2, a = true) => {
    $(s2).hidden = !a;
  };
  var V = gorunum($("#sahne"));
  var O = null;
  var ekran = "menu";
  var son = 0;
  var konusT = 0;
  var konusan = "";
  var sonLaf = 0;
  var serT = 0;
  var ozel = window.__ozel ?? ozelGun();
  var odulBekle = 0;
  var odulde = false;
  var babaBul = (id) => BABAANNE.find((b) => b.id === id);
  var sonKul = {};
  function lafSec(L, ad) {
    let i, d = 0;
    do {
      i = Math.random() * L.length | 0;
      if (ses.var(`${ad}${i}`) === false && Math.random() < 0.45) i = Math.random() * L.length | 0;
    } while (L.length > 1 && (sonKul[ad] || []).includes(i) && d++ < 8);
    sonKul[ad] = [i, ...sonKul[ad] || []].slice(0, Math.min(3, L.length - 1));
    return i;
  }
  function soyle(kat, { kim, zorla, ihtimal = 1, idx } = {}) {
    const t = performance.now() / 1e3;
    if (!zorla && (t - sonLaf < 2.3 || Math.random() > ihtimal)) return;
    const L = kim ? REPLIK[kim][kat] : REPLIK[V.tip][kat];
    if (!L) return;
    const ad = `${kim || V.tip}_${kat}`, i = idx ?? lafSec(L, ad);
    sonLaf = t;
    const d = ses.konus(ad + i);
    konusT = Math.max(d + 0.35, 1.1 + L[i].length * 0.032);
    konusan = kim || "b";
    balon(L[i], kim, kat);
  }
  function balon(m, kim, kat) {
    const b = $("#balon");
    b.firstElementChild.textContent = m;
    b.className = (kim ? "sol " : "") + (kat.startsWith("yakala") || kat === "eski" || kat === "kus" ? "kiz " : "");
    b.hidden = false;
    void b.offsetWidth;
    b.classList.add("pat");
    const hud = $("#hud").hidden ? 0 : $(".hud-sira").getBoundingClientRect().bottom + b.offsetHeight + 8;
    b.style.top = Math.max(hud, (kim ? V.T - 262 : V.T - 330) * V.k) + "px";
  }
  function serit(m, renk = "", sure = 2.4) {
    const s2 = $("#serit");
    s2.hidden = true;
    void s2.offsetWidth;
    s2.textContent = m;
    s2.className = renk;
    s2.hidden = false;
    serT = sure;
  }
  var olayla = {
    faz(f2) {
      if (f2 === "servis") {
        soyle("servis", { ihtimal: O.s.ders >= 0 ? 0 : 0.5 });
        V.bakPoz = ["kepce", "bel", "sofra", "kepce"][Math.random() * 4 | 0];
      }
      if (f2 === "gidis") {
        ses.cal("dugme", 0.25, 0.6);
        soyle("don", { ihtimal: 0.34 });
      }
      if (f2 === "numara") soyle("don", { ihtimal: 0.55, zorla: Math.random() < 0.5, idx: 1 });
      if (f2 === "uyari") ses.cal("uyari", 0.9);
      if (f2 === "telefon") {
        ses.cal("telefon", 0.9);
        ses.cal("telefon", 0.7, 1, 1.9);
      }
    },
    tabak(y) {
      V.tabakDus = 0;
      ses.cal("tabak", 0.55);
      if (y.altin) {
        serit("Altın tabak! Hepsini kendin ye", "sari");
        ses.cal("altin", 1);
      }
    },
    birikti() {
      ses.cal("tabak", 0.5, 0.85);
      V.salla(2);
    },
    tasti() {
      serit("Sofrada yer kalmadı!");
      ses.cal("tabak", 1, 0.7);
      V.salla(6);
    },
    ye({ y, i }) {
      V.ucur(y.id, i, "agiz");
      ses.cal("ham" + i % 3, 0.9, 0.95 + O.s.mide * 1e-3);
      reklam.titre2();
      V.sonId = y.id;
      if (O.goruyor() && Math.random() < 0.22) V.goster("mutlu", 0.7, Math.random() < 0.4 ? "dua" : void 0);
    },
    kedi({ y, i, n }) {
      V.ucur(y.id, i, "kedi", n);
      V.kediYap("ye", 0.6);
      ses.cal("hapur", 0.8, 1, 0.2);
      reklam.titre2();
      V.sonId = y.id;
    },
    kediIstemez() {
      V.kediYap("igren", 0.7);
      ses.cal("igren", 0.8);
      V.yazi("Sevmem!", 118, -140, "#efda9a", 22);
    },
    kediTok() {
      V.kediYap("miyav", 1);
      ses.cal("miyav", 1);
      V.yazi("Miyaaav!", 112, -146, "#f3bcb4", 27);
      V.unlem = 0.5;
    },
    saksi({ y, i }) {
      V.ucur(y.id, i, "saksi");
      V.saksiSars = 1;
      ses.cal("yaprak", 0.8, 1, 0.16);
      reklam.titre2();
      V.sonId = y.id;
    },
    saksiTok() {
      V.saksiSars = 1.4;
      ses.cal("dugme", 0.6, 0.5);
      V.yazi("Saksı doldu", -112, -40, "#efda9a", 21);
    },
    bitti({ nasil }) {
      const s2 = O.s;
      const e = $("#sayac");
      $("#tabakSayi").textContent = s2.tabak;
      e.classList.remove("vur");
      void e.offsetWidth;
      e.classList.add("vur");
      ses.cal("kasik", 0.55, 1 + Math.min(s2.seri, 14) * 0.025);
      if (nasil === "ye") {
        if (O.goruyor() && s2.ders < 0) {
          V.kalp(2);
          soyle("aferin", { ihtimal: 0.3 });
        }
      } else V.yazi("+1 tabak", 0, 60, "#fefcf7", 25);
      if (s2.seri && s2.seri % 10 === 0) {
        V.yazi(s2.seri + " tabak ara vermeden!", 0, -20, "#e8cb73", 24, 1.4);
      }
      ses.tempo(1 + Math.min(0.16, s2.tabak * 22e-4));
    },
    altinTabak() {
      V.altin(8);
      ses.cal("altin", 1);
      ses.cal("altin", 0.8, 1.2, 0.12);
      V.yazi("+6 çeyrek", 0, 40, "#e8cb73", 28);
    },
    yakalandi({ kim, komsu }) {
      ses.sus();
      ses.cal("yakala", 1);
      reklam.titre("HEAVY");
      V.salla(5);
      sonLaf = 0;
      if (komsu) {
        serit("Komşu gördü, babaanneye söyledi!");
      }
      setTimeout(() => {
        if (O) kim === "saksi" ? Math.random() < 0.55 ? soyle("yakalaSaksi", { zorla: true }) : soyle("yakala", { zorla: true, idx: 0 }) : soyle("yakala", { zorla: true });
      }, 230);
      setTimeout(() => {
        if (O && !O.s.bitti) {
          V.terlikAt();
          ses.cal("terlik", 0.8);
        }
      }, 560);
      kapat("#bahaneler");
    },
    dersYanlis() {
      ses.cal("dugme", 0.5, 0.5);
      V.yazi("Şu an sana bakıyor!", 0, -40, "#efda9a", 22);
    },
    yesene() {
      soyle("yesene", { ihtimal: 0.8 });
    },
    numaraBitti() {
      V.yazi("Numarayı yemedin!", 0, -120, "#c9e5ab", 25, 1.2);
      ses.cal("altin", 0.6);
    },
    bahaneAc(b) {
      ses.cal("sec", 0.7);
      const S = $("#secenek");
      S.innerHTML = "";
      b.sec.forEach((id, i) => {
        const d = document.createElement("button");
        d.textContent = BAHANE[id];
        d.onclick = () => O && O.bahaneSec(i);
        S.append(d);
      });
      goster("#bahaneler");
      goster("#kumanda", false);
    },
    bahaneYok() {
      ses.cal("dugme", 0.5, 0.5);
      V.yazi("Arkası dönük, duymaz", 0, -60, "#efda9a", 21);
    },
    bahaneOldu(m) {
      kapat("#bahaneler");
      V.goster("sevecen", 1.2, "dua");
      ses.cal("isik", 0.6);
      V.yazi('"' + m + '"', 0, 150, "#fefcf7", 19, 1.3);
      setTimeout(() => O && soyle("tamam", { zorla: true }), 250);
    },
    bahaneEski(m) {
      kapat("#bahaneler");
      V.goster("kizgin", 1.6, "isaret");
      ses.cal("yakala", 0.7);
      V.salla(3);
      V.yazi('"' + m + '"', 0, 150, "#f3bcb4", 19, 1.3);
      setTimeout(() => O && soyle("eski", { zorla: true }), 250);
    },
    bahaneSustu() {
      kapat("#bahaneler");
      V.goster("supheli", 1.2);
      V.yazi("Iıı… şey…", 0, 150, "#efda9a", 22, 1.2);
    },
    olay(o) {
      if (o === "telefon") serit("Telefon! Arkası dönükken kaçır", "mavi", 3);
      if (o === "komsu") {
        ses.cal("zil", 0.9);
        serit("Komşu Nermin pencerede, o da görür!", "", 3.2);
        setTimeout(() => soyle("gel", { kim: "komsu", zorla: true, idx: 0 }), 500);
        setTimeout(() => O?.s.olay === "komsu" && soyle("gel", { kim: "komsu", idx: 1, zorla: true }), 4200);
      }
      if (o === "soda") {
        serit("Dedeye dokun, sodayı kap!", "mavi", 3);
        soyle("soda", { kim: "dede", zorla: true });
      }
      if (o === "ittir") {
        serit("Dede tabağını itiyor! Ona dokun", "", 2.8);
        soyle("ittir", { kim: "dede", zorla: true });
      }
      if (o === "elektrik") {
        ses.cal("elektrik", 1);
        serit("Elektrik gitti! Kimse görmez", "mavi", 3);
        V.goster("saskin", 1);
      }
    },
    olayBitti(o) {
      serT = Math.min(serT, 0.15);
      if (o === "komsu") soyle("git", { kim: "komsu", zorla: true });
    },
    isikGeldi() {
      ses.cal("isik", 0.9);
      V.flas = 0.8;
      V.unlem = 0.5;
    },
    sodaIcti() {
      ses.cal("soda", 1);
      V.yazi("Oh, açıldım!", 0, 90, "#b2e6cc", 27, 1.2);
      V.kivilcim(0, 180, 16, ["#b2e6cc", "#fff"], 170);
      reklam.titre();
    },
    dedeGeri() {
      soyle("geri", { kim: "dede", zorla: true });
      V.dedeYuz = "tuh";
      ses.cal("sec", 0.7);
      V.altin(1, -90, -60);
    },
    dedeKoydu() {
      ses.cal("tabak", 0.9);
      V.yazi("Dede köftesini kakaladı", 0, 40, "#f3bcb4", 22, 1.3);
    },
    ogun({ ogun, gun }) {
      V.kur({ ogun });
      ses.cal("ogun", 0.9);
      serit((ogun === 0 ? gun + ". gün, " : "") + OGUN[ogun].ad, "sari", 2.6);
      V.altin(3);
    },
    ders(n) {
      dersGoster(n);
    },
    devam() {
      ses.muzik("muzik_oyun");
    },
    son(n) {
      oyunBitti(n);
    }
  };
  function dersGoster(n) {
    const M = ["Babaanne tabağını doldurdu. Bakarken yemezsen alınır, tabağa dokun ve ye.", "Arkasını döndü! Hemen kediye ver, midene yer kalsın.", "Kedi doyarsa saksı var. Saksıya da dök.", "Dikkat, dönüyor! Ünlemi görünce elini çek, yoksa terliği yersin.", "Çok geldiyse bahane bul. Aynı bahaneyi iki kere yutmaz, aklında tut.", "Miden dolmasın, gönlü kırılmasın. Gözlüğü yandan parlıyorsa numara yapıyordur!"];
    $("#b-dur").hidden = n >= 0;
    if (n < 0) {
      goster("#ders", false);
      V.dokun = null;
      if (!K.ders) {
        K.ders = 1;
        kaydet();
      }
      return;
    }
    $("#ders p").textContent = M[n];
    goster("#ders");
    $("#ders button").hidden = n !== 5;
    V.dokun = ["tabak", "kedi", "saksi", null, null, null][n];
    $$("#kumanda .emaye").forEach((b) => b.classList.toggle("firsat", { ye: 0, kedi: 1, saksi: 2, bahane: 4 }[b.dataset.is] === n));
  }
  $("#ders button").onclick = () => {
    ses.cal("dugme");
    O.dersBitir();
    K.ders = 1;
    kaydet();
  };
  function kapat(s2) {
    goster(s2, false);
    if (s2 === "#bahaneler" && ekran === "oyun") goster("#kumanda");
  }
  function ac(ad) {
    ["menu", "babaanneler", "ceyiz", "gorevler", "harclik", "ayarlar", "mola", "kurtar", "sonuc", "paylasim"].forEach((e) => goster("#" + e, e === ad));
    if (ad !== "oyun") {
      goster("#hud", false);
      goster("#kumanda", false);
      goster("#bahaneler", false);
      goster("#ders", false);
    }
    const e0 = ekran;
    ekran = ad;
    const M = (e) => e === "menu" || e === "babaanneler";
    if (M(e0) !== M(ad) && (M(ad) || ad === "oyun")) boyut();
    $("#b-dur").hidden = ad === "oyun" && !!O && O.s.ders >= 0;
  }
  function altinYaz() {
    $$("#c-altin b,.altin-cip b").forEach((b) => b.textContent = Math.floor(K.altin));
  }
  var menuYemekler = () => {
    const B = babaBul(V.tip);
    V.menuYemek = B.menu[Math.random() * B.menu.length | 0];
  };
  function boyut() {
    const eW = $("#sahne").clientWidth || innerWidth, eH = $("#sahne").clientHeight || innerHeight, b = Math.min(eW * 0.01, eH * 462e-5, 5.2);
    const al = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--alpx")) || 0;
    const k = Math.min(eW / 400, eH / 780);
    V.altAlan = ekran === "menu" || ekran === "babaanneler" ? Math.min(306, Math.max(236, eH / k - 556)) : 206 + (b * 26 + al * 0.7 + 14) / k;
    V.boyut();
  }
  function menuAc() {
    O = null;
    ac("menu");
    V.kur({ tip: K.tip, ogun: saatOgun(), ortu: K.ortu, ozel });
    V.kediTur = K.kedi;
    V.tabakDus = 1;
    V.par.length = 0;
    V.terlik = null;
    menuYemekler();
    altinYaz();
    const r = K.rekor[K.tip];
    $("#rekorYazi").textContent = r ? `${babaBul(K.tip).ad} rekorun: ${r} tabak` : babaBul(K.tip).ad + " seni bekliyor";
    $("#b-harclik").classList.toggle("var", harclikVar());
    $("#b-harclik b").textContent = harclikVar() ? "Harçlığını al" : "Harçlık yarın";
    const n = K.gorev.filter((g) => gorevBilgi(g).bitti).length, m = $("nav mark");
    m.hidden = !n;
    m.textContent = n;
    V.menuPoz = "el";
    ses.muzik("muzik_menu");
    ses.tempo(1);
  }
  var saatOgun = () => {
    const h = (/* @__PURE__ */ new Date()).getHours();
    return h < 5 ? 4 : h < 11 ? 0 : h < 16 ? 1 : h < 19 ? 2 : h < 22 ? 3 : 4;
  };
  function basla() {
    ses.baslat();
    ses.sus();
    O = null;
    ac("oyun");
    $("#balon").hidden = true;
    V.par.length = 0;
    V.terlik = null;
    V.gecT = 0;
    V.sonId = null;
    V.kur({ tip: K.tip, ogun: 0, ortu: K.ortu, ozel });
    V.kediTur = K.kedi;
    O = yeniOyun({ tip: K.tip, guc: K.guc, ders: !K.ders, ozel, olay: (a, v) => {
      window.__olay?.(a, v);
      olayla[a]?.(v);
    } });
    window.__O = O;
    $("[data-is=kedi] i").replaceChildren(simge("kedi", 64, K.kedi));
    $("#tabakSayi").textContent = "0";
    goster("#hud");
    goster("#kumanda");
    $("#serit").hidden = true;
    dersGoster(K.ders ? -1 : 0);
    reklam.gecisHazirla(K.oyun);
    ses.muzik("muzik_oyun");
    ses.tempo(1);
    soyle("merhaba", { zorla: true });
  }
  function oyunBitti(n) {
    goster("#bahaneler", false);
    goster("#kumanda", false);
    $("#serit").hidden = true;
    V.dokun = null;
    ses.muzik("yok");
    ses.sus();
    if (n === "kalkti") return sonucAc();
    ses.cal(n === "doydu" ? "doydu" : "kustu", 1);
    reklam.titre("HEAVY");
    setTimeout(() => O && soyle(n === "doydu" ? "doy" : "kus", { zorla: true }), 900);
    const bu = O;
    setTimeout(() => {
      if (O !== bu || !O.s.bitti) return;
      O.s.devam ? sonucAc() : kurtarAc(n);
    }, 2700);
  }
  function kurtarAc(n) {
    ac("kurtar");
    $("#balon").hidden = true;
    const doy = n === "doydu", P3 = $("#kurtar");
    P3.querySelector("h2").textContent = doy ? "Sofrada uyuyakaldın" : "Babaanne küstü";
    P3.querySelector(".not").textContent = `${O.s.tabak} tabak dayandın. ` + (doy ? "Bir soda iç, kaldığın yerden devam et." : "Elini öp, barışın, devam et.");
    const b = P3.querySelector(".dugme.kirmizi");
    b.textContent = doy ? "Soda iç, devam et" : "Elini öp, devam et";
    if (reklam.var()) b.textContent += " (reklam)";
    const c = P3.querySelector("canvas").getContext("2d");
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 420, 420);
    c.lineJoin = c.lineCap = "round";
    c.save();
    c.beginPath();
    c.arc(210, 210, 196, 0, 7);
    c.fillStyle = doy ? "#b0d5c7" : "#e9b3c0";
    c.fill();
    c.lineWidth = 9;
    c.strokeStyle = INK;
    c.stroke();
    c.clip();
    c.translate(210, 268);
    c.scale(1.16, 1.16);
    babaanneCiz(c, { tip: V.tip, yaw: doy ? 0 : 0.3, ifade: doy ? "mutlu" : "uzgun", poz: doy ? "dua" : "kavusuk", t: 1, gozx: 0, gozy: 0.3, yas: !doy, ozel: V.ozel });
    c.restore();
  }
  async function odulIste() {
    if (odulde) return false;
    odulde = true;
    $("#arayuz").classList.add("mesgul");
    if (reklam.var()) ses.duraklat(true);
    try {
      return await reklam.odullu();
    } finally {
      odulde = false;
      $("#arayuz").classList.remove("mesgul");
      ses.duraklat(false);
    }
  }
  $("#kurtar .kirmizi").onclick = async () => {
    const bu = O;
    if (!await odulIste() || O !== bu || ekran !== "kurtar") return;
    ac("oyun");
    goster("#hud");
    goster("#kumanda");
    ses.cal("soda");
    O.devam();
  };
  $("#kurtar .duz").onclick = () => {
    ses.cal("dugme");
    sonucAc();
  };
  function sonucAc() {
    if (!O || O.sayildi) return;
    O.sayildi = true;
    delete K.yarim;
    const s2 = O.s, eski = K.rekor[s2.tip] || 0, yeni = s2.tabak > eski, kaz = Math.max(1, Math.round(s2.altin));
    K.oyun++;
    K.toplam += s2.tabak;
    K.altin += kaz;
    if (yeni) K.rekor[s2.tip] = s2.tabak;
    const g = gorevIsle(s2);
    K.ders = 1;
    kaydet();
    odulBekle = kaz;
    ac("sonuc");
    $("#balon").hidden = true;
    const c = $("#kasnak").getContext("2d");
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 840, 900);
    kasnakCiz(c, 420, 480, 370, s2.tabak, "tabak");
    $(".durum").textContent = yeni && eski ? `Yeni rekor! Eskisi ${eski} tabaktı.` : yeni ? "İlk rekorun hayırlı olsun!" : s2.tabak === eski ? "Rekorunla berabere kaldın!" : `Rekorun ${eski} tabak. ${eski - s2.tabak < 5 ? "Ramak kalmış!" : "Bir sofra daha?"}`;
    $(".kazanc b").textContent = "+" + kaz;
    const ik = $("#b-ikikat");
    ik.hidden = kaz < 3;
    ik.disabled = false;
    ik.textContent = reklam.var() ? "İki katı (reklam)" : "İki katı al";
    ik.hidden ||= !reklam.yerel && K.oyun % 2 === 0;
    const G = $(".gorevnot");
    G.hidden = !g;
    G.textContent = g > 1 ? g + " görev bitti, ödüllerini al!" : "Bir görev bitti, ödülünü al!";
    ses.cal(yeni ? "odul" : "ogun", 0.9);
    ses.muzik("muzik_menu");
    reklam.gecis();
  }
  $("#b-ikikat").onclick = async (e) => {
    const b = e.currentTarget, o = odulBekle;
    if (!o || !await odulIste()) return;
    odulBekle = 0;
    K.altin += o;
    kaydet();
    $(".kazanc b").textContent = "+" + o * 2;
    b.hidden = true;
    ses.cal("altin");
  };
  $("#b-tekrar").onclick = () => {
    ses.cal("dugme");
    basla();
  };
  $("#b-eve").onclick = () => {
    ses.cal("dugme");
    menuAc();
  };
  function kartCiz(tabak, tip) {
    const [cv, c] = yeniTuval(1080, 1350);
    const B = babaBul(tip);
    c.drawImage($("#sahne"), 0, 0, 1, 1, 0, 0, 1, 1);
    c.fillStyle = "#c24655";
    c.fillRect(0, 0, 1080, 1350);
    const D3 = ORTU_DESEN.kiraz;
    c.save();
    c.globalAlpha = 0.16;
    c.scale(2, 2);
    for (let y = 0; y < 700; y += 80) for (let x = 0; x < 560; x += 80) {
      c.save();
      c.translate(x, y);
      D3[1](c);
      c.restore();
    }
    c.restore();
    c.save();
    c.beginPath();
    c.arc(790, 900, 360, 0, 7);
    c.fillStyle = "#b0d5c7";
    c.fill();
    c.lineWidth = 10;
    c.strokeStyle = INK;
    c.stroke();
    c.restore();
    c.save();
    c.translate(790, 1010);
    c.scale(2.5, 2.5);
    babaanneCiz(c, { tip, yaw: -0.22, ifade: "konusan", kon: 0.7, poz: "kepce", t: 1, gozx: -0.5, gozy: 0.2 });
    c.restore();
    c.fillStyle = "#2d4774";
    c.fillRect(0, 1160, 1080, 190);
    c.fillStyle = INK;
    c.fillRect(0, 1152, 1080, 9);
    logoCiz(c, 540, 222, 1.7);
    kasnakCiz(c, 300, 780, 268, tabak, "tabak");
    c.textAlign = "center";
    c.fillStyle = "#fff";
    c.font = '800 54px "Baloo 2"';
    c.fillText(`${B.ad} sofrasında ${tabak} tabak dayandım.`, 540, 1238, 1e3);
    c.font = "58px Shrikhand";
    c.fillStyle = "#e8cb73";
    c.fillText("Sen kaç dayanırsın?", 540, 1310);
    return cv;
  }
  $("#b-paylas").onclick = async () => {
    ses.cal("dugme");
    const s2 = O.s, cv = kartCiz(s2.tabak, s2.tip), blob = await new Promise((o) => cv.toBlob(o, "image/png"));
    const bag = MAGAZA.ios || MAGAZA.android || WEB;
    if (!await reklam.paylas(blob, `${babaBul(s2.tip).ad} sofrasında ${s2.tabak} tabak dayandım. Sen kaç dayanırsın? #YeterBabaanne ${bag}`.trim())) {
      $("#paylasim img").src = cv.toDataURL("image/jpeg", 0.9);
      ac("paylasim");
    }
  };
  $("#paylasim .geri").onclick = () => ac("sonuc");
  var sira = 0;
  function babaGoster(i, ilk) {
    sira = (i + BABAANNE.length) % BABAANNE.length;
    const B = BABAANNE[sira], k = $(".kart"), acik = K.acik.includes(B.id);
    V.kur({ tip: B.id });
    V.yaw = ilk ? V.yaw : -1.2;
    V.menuYemek = B.menu[0];
    V.menuPoz = ["el", "bel", "kepce", "bel", "dua"][sira];
    V.gecT = 0;
    k.querySelector("h2").textContent = B.ad;
    k.querySelector(".yer").textContent = B.yer + (K.rekor[B.id] ? `, rekorun ${K.rekor[B.id]} tabak` : "");
    k.querySelector(".tanim").textContent = B.tanim;
    k.querySelector(".ozellik").textContent = B.ozellik;
    const b = k.querySelector(".dugme");
    b.className = "dugme " + (acik ? "kirmizi" : "hardal");
    b.disabled = !acik && K.altin < B.fiyat;
    b.innerHTML = acik ? "Bu sofraya otur" : `<span class="fiyat">${B.fiyat}</span> ${b.disabled ? "çeyrek biriktir" : "ile tanış"}`;
    k.querySelector(".noktalar").innerHTML = BABAANNE.map((_, j) => `<b class="${j === sira ? "on" : ""}"></b>`).join("");
    if (!ilk) {
      sonLaf = 0;
      soyle("merhaba", { zorla: true, idx: 0 });
    }
  }
  $(".sol").onclick = () => {
    ses.cal("sec", 0.7);
    babaGoster(sira - 1);
  };
  $(".sagok").onclick = () => {
    ses.cal("sec", 0.7);
    babaGoster(sira + 1);
  };
  $(".kart .dugme").onclick = () => {
    const B = BABAANNE[sira];
    if (K.acik.includes(B.id)) {
      K.tip = B.id;
      kaydet();
      ses.cal("dugme");
      basla();
    } else if (K.altin >= B.fiyat) {
      K.altin -= B.fiyat;
      K.acik.push(B.id);
      K.tip = B.id;
      kaydet();
      altinYaz();
      ses.cal("odul");
      V.kivilcim(0, -250, 40, ["#e8cb73", "#dc6776", "#8ac5a8", "#fff"], 330);
      V.goster("mutlu", 2, "dua");
      babaGoster(sira, true);
      soyle("aferin", { zorla: true, idx: 0 });
    }
  };
  var sekme = "guc";
  function ceyizCiz() {
    altinYaz();
    $$(".sekme button").forEach((b) => b.classList.toggle("on", b.dataset.t === sekme));
    const L = $("#ceyiz .liste");
    L.innerHTML = "";
    const satir = (ik, ad, alt, dug2) => {
      const d = document.createElement("div");
      d.className = "satir";
      d.innerHTML = `<i></i><div><h3></h3>${alt}</div>`;
      d.querySelector("i").replaceWith(ik);
      d.querySelector("h3").textContent = ad;
      d.append(dug2);
      L.append(d);
    };
    const dug = (m, f2, kap, sin = "hardal") => {
      const b = document.createElement("button");
      b.className = "dugme " + sin;
      b.innerHTML = m;
      b.disabled = kap;
      b.onclick = f2;
      return b;
    };
    const ikon = (a, s2) => {
      const i = document.createElement("i");
      i.append(simge(a, 64, s2));
      return i;
    };
    const al = (f2) => {
      if (K.altin < f2) return false;
      K.altin -= f2;
      ses.cal("altin");
      ses.cal("kasik", 0.6);
      return true;
    };
    if (sekme === "guc") CEYIZ.forEach((g) => {
      const n = K.guc[g.id] || 0, f2 = g.fiyat[n];
      satir(ikon(g.id), g.ad, `<p>${g.acik}</p><div class="seviye">${g.fiyat.map((_, i) => `<b class="${i < n ? "d" : ""}"></b>`).join("")}</div>`, f2 ? dug(`<span class="fiyat">${f2}</span>`, () => {
        if (al(f2)) {
          K.guc[g.id] = n + 1;
          kaydet();
          ceyizCiz();
        }
      }, K.altin < f2) : dug("Tamam", null, true));
    });
    const esya = (D3, sahip, sec, ik, uy) => D3.forEach((e) => {
      const v = K[sahip].includes(e.id), on = K[sec] === e.id;
      satir(ik(e), e.ad, "", on ? dug("Seçili", null, true) : v ? dug("Seç", () => {
        K[sec] = e.id;
        uy();
        kaydet();
        ses.cal("sec");
        ceyizCiz();
      }, false, "beyaz") : dug(`<span class="fiyat">${e.fiyat}</span>`, () => {
        if (al(e.fiyat)) {
          K[sahip].push(e.id);
          K[sec] = e.id;
          uy();
          kaydet();
          ceyizCiz();
        }
      }, K.altin < e.fiyat));
    });
    if (sekme === "kedi") esya(KEDILER, "kediler", "kedi", (e) => ikon("kedi", e.id), () => {
      V.kediTur = K.kedi;
      ses.cal("miyav2");
    });
    if (sekme === "ortu") esya(ORTULER, "ortuler", "ortu", (e) => {
      const [cv, c] = yeniTuval(80, 80, 2);
      c.fillStyle = ORTU_DESEN[e.id][0];
      c.fillRect(0, 0, 80, 80);
      ORTU_DESEN[e.id][1](c);
      cv.className = "kum";
      return cv;
    }, () => V.kur({ ortu: K.ortu }));
  }
  $$(".sekme button").forEach((b) => b.onclick = () => {
    sekme = b.dataset.t;
    ses.cal("dugme", 0.6);
    ceyizCiz();
  });
  function gorevCiz() {
    const L = $("#gorevler .liste");
    L.innerHTML = "";
    K.gorev.forEach((g, i) => {
      const b = gorevBilgi(g), d = document.createElement("div");
      d.className = "gorev";
      d.innerHTML = `<h3></h3><div class="s"><div class="bar"><b style="transform:scaleX(${b.n / b.hedef})"></b></div><span>${b.n}/${b.hedef}</span></div>`;
      d.querySelector("h3").textContent = b.ad;
      const u2 = document.createElement("button");
      u2.className = "dugme " + (b.bitti ? "kirmizi" : "hardal");
      u2.disabled = !b.bitti;
      u2.innerHTML = b.bitti ? `${b.odul} çeyreği al` : `Ödül <span class="fiyat">${b.odul}</span>`;
      u2.onclick = () => {
        if (gorevAl(i)) {
          ses.cal("altin");
          ses.cal("odul", 0.7);
          altinYaz();
          gorevCiz();
        }
      };
      d.append(u2);
      L.append(d);
    });
  }
  function harclikCiz() {
    const n = harclikSira() % 7, v = harclikVar();
    $(".gunler").innerHTML = HARCLIK.map((m, i) => `<div class="${i < n || !v && i < (n || 7) ? "al" : i === n && v ? "bugun" : ""}">${i + 1}. gün<b>${m}</b></div>`).join("");
    const b = $("#harclik .dugme");
    b.disabled = !v;
    b.textContent = v ? "Elini öp, harçlığı al" : "Yarın yine gel";
  }
  $("#harclik .dugme").onclick = () => {
    const m = harclikAl();
    if (m) {
      ses.cal("odul");
      ses.cal("altin", 1, 1, 0.3);
      altinYaz();
      harclikCiz();
      V.goster("mutlu", 3, "dua");
    }
  };
  function ayarCiz() {
    const L = $("#ayarlar .liste");
    L.innerHTML = "";
    const an = (ad, k) => {
      const b = document.createElement("button");
      b.className = "anahtar" + (K[k] ? " on" : "");
      b.setAttribute("aria-pressed", !!K[k]);
      b.innerHTML = `<span>${ad}</span><b></b>`;
      b.onclick = () => {
        K[k] = K[k] ? 0 : 1;
        ayarUygula();
        kaydet();
        ses.cal("dugme");
        ayarCiz();
      };
      L.append(b);
    };
    an("Müzik", "muzik");
    an("Sesler", "ses");
    an("Titreşim", "titre");
    const d = document.createElement("button");
    d.className = "anahtar";
    d.textContent = "Nasıl oynanır, baştan göster";
    d.onclick = () => {
      K.ders = 0;
      basla();
    };
    L.append(d);
    const g = document.createElement("a");
    g.className = "anahtar";
    g.href = GIZLILIK;
    g.target = "_blank";
    g.rel = "noopener";
    g.textContent = "Gizlilik politikası";
    if (reklam.yerel) L.append(g);
    const s2 = document.createElement("p");
    s2.className = "not";
    s2.textContent = `Sürüm ${SURUM}. Çizim, müzik ve kod bu oyuna özeldir.`;
    L.append(s2);
  }
  function ayarUygula() {
    ses.muzikAcik = !!K.muzik;
    ses.sesAcik = !!K.ses;
    ses.ayar();
    $("[data-m=muzik]").textContent = "Müzik " + (K.muzik ? "açık" : "kapalı");
    $("[data-m=ses]").textContent = "Sesler " + (K.ses ? "açık" : "kapalı");
  }
  var titT = 0;
  var t0 = reklam.titre;
  reklam.titre = (tip) => K.titre && t0(tip);
  reklam.titre2 = () => {
    const n = performance.now();
    if (n - titT > 90) {
      titT = n;
      reklam.titre("LIGHT");
    }
  };
  $("#b-basla").onclick = () => {
    ses.cal("dugme");
    basla();
  };
  $$("nav button").forEach((b) => b.onclick = () => {
    ses.baslat();
    ses.cal("dugme");
    const e = b.dataset.ac;
    ac(e);
    if (e === "babaanneler") babaGoster(BABAANNE.findIndex((x) => x.id === K.tip), true);
    if (e === "ceyiz") ceyizCiz();
    if (e === "gorevler") gorevCiz();
    altinYaz();
  });
  $("#c-altin").onclick = () => {
    sekme = "guc";
    ac("ceyiz");
    ceyizCiz();
  };
  $("#b-harclik").onclick = () => {
    ses.baslat();
    ses.cal("dugme");
    ac("harclik");
    harclikCiz();
  };
  $("#b-ayar").onclick = () => {
    ses.baslat();
    ses.cal("dugme");
    ac("ayarlar");
    ayarCiz();
  };
  $$(".ekran:not(#paylasim) .geri").forEach((b) => b.onclick = () => {
    ses.cal("dugme", 0.7);
    menuAc();
  });
  function duraklat(a) {
    if (!O || O.s.bitti || ekran !== "oyun" && a) return;
    O.s.dur = a;
    if (a) {
      goster("#mola");
      ekran = "mola";
    } else {
      goster("#mola", false);
      ekran = "oyun";
    }
  }
  $("#b-dur").onclick = () => {
    ses.cal("dugme");
    duraklat(true);
  };
  $$("[data-m]").forEach((b) => b.onclick = () => {
    ses.cal("dugme");
    const m = b.dataset.m;
    if (m === "devam") duraklat(false);
    if (m === "kalk") {
      duraklat(false);
      goster("#mola", false);
      O.bitir();
    }
    if (m === "muzik" || m === "ses") {
      K[m] = K[m] ? 0 : 1;
      ayarUygula();
      kaydet();
    }
  });
  var yap = { ye: () => O.ye(), kedi: () => O.kedi(), saksi: () => O.saksi(), bahane: () => {
    if (O.s.sogu > 0) ses.cal("dugme", 0.4, 0.5);
    else O.bahaneAc();
  } };
  $$("#kumanda .emaye").forEach((b) => b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (O && ekran === "oyun") yap[b.dataset.is]();
  }));
  $("#sahne").addEventListener("pointerdown", (e) => {
    ses.baslat();
    const n = V.nerede(e.clientX, e.clientY);
    if (ekran === "oyun" && O) {
      if (O.s.bahane) return;
      if (n === "dede") O.dede();
      else if (n === "tabak") O.ye();
      else if (n === "kedi") O.kedi();
      else if (n === "saksi") O.saksi();
    } else if (ekran === "menu" || ekran === "babaanneler") {
      if (n === "babaanne") {
        V.zipla = 14;
        soyle(["servis", "aferin", "yesene"][Math.random() * 3 | 0], { zorla: true });
      }
      if (n === "kedi") {
        V.kediYap("miyav", 0.8);
        ses.cal(Math.random() < 0.5 ? "miyav" : "miyav2");
      }
      if (n === "saksi") {
        V.saksiSars = 1;
        ses.cal("yaprak");
      }
      if (n === "tabak") menuYemekler();
    }
  });
  var kx = null;
  $("#babaanneler").addEventListener("pointerdown", (e) => {
    kx = e.target.closest("button") ? null : e.clientX;
  });
  $("#babaanneler").addEventListener("pointerup", (e) => {
    if (kx !== null && Math.abs(e.clientX - kx) > 40) {
      ses.cal("sec", 0.7);
      babaGoster(sira + (e.clientX < kx ? 1 : -1));
    } else if (kx !== null && V.nerede(e.clientX, e.clientY) === "babaanne") {
      V.zipla = 14;
      soyle("servis", { zorla: true });
    }
    kx = null;
  });
  addEventListener("keydown", (e) => {
    if (e.repeat && e.key !== " ") return;
    if (ekran === "oyun" && O) {
      if (O.s.bahane && "123".includes(e.key)) return O.bahaneSec(+e.key - 1);
      const t = { " ": "ye", ArrowDown: "ye", ArrowRight: "kedi", ArrowLeft: "saksi", ArrowUp: "bahane" }[e.key];
      if (t) {
        e.preventDefault();
        yap[t]();
      }
      if (e.key === "Escape") duraklat(true);
    } else if (ekran === "mola" && e.key === "Escape") duraklat(false);
  });
  addEventListener("pointerdown", () => ses.baslat(), { once: false, capture: true });
  function arkaya(a) {
    if (a) {
      duraklat(true);
      ses.duraklat(true);
      if (O && !O.sayildi && O.s.tabak) K.yarim = { tip: O.s.tip, tabak: O.s.tabak, altin: Math.round(O.s.altin) };
      kaydet();
    } else if (!odulde) ses.duraklat(false);
  }
  document.addEventListener("visibilitychange", () => arkaya(document.hidden));
  addEventListener("pagehide", () => arkaya(true));
  reklam.arkaPlan(arkaya);
  reklam.geriTusu(() => {
    if (odulde) return true;
    if (ekran === "oyun") {
      if (O?.s.bahane) O.bahaneSec(-1);
      else duraklat(true);
      return true;
    }
    if (ekran === "mola") {
      duraklat(false);
      return true;
    }
    if (ekran === "kurtar") {
      sonucAc();
      return true;
    }
    if (ekran === "paylasim") {
      ac("sonuc");
      return true;
    }
    if (ekran !== "menu") {
      menuAc();
      return true;
    }
    return false;
  });
  addEventListener("resize", boyut);
  addEventListener("contextmenu", (e) => e.preventDefault());
  V.onTerlik = () => {
    ses.cal("sap", 1);
    reklam.titre("HEAVY");
  };
  var E = { mide: $("#o-mide"), gonul: $("#o-gonul") };
  E.mb = E.mide.querySelector(".bar b");
  E.gb = E.gonul.querySelector(".bar b");
  var D2 = Object.fromEntries($$("#kumanda .emaye").map((b) => [b.dataset.is, b]));
  var gm = 0;
  var gg = 80;
  function hudGuncelle(dt) {
    const s2 = O.s;
    gm += (s2.mide - gm) * Math.min(1, dt * 12);
    gg += (s2.gonul - gg) * Math.min(1, dt * 12);
    E.mb.style.transform = `scaleX(${gm / 100})`;
    E.mb.style.background = gm < 55 ? "#84aa60" : gm < 78 ? "#d6ae50" : "#c9684f";
    E.gb.style.transform = `scaleX(${gg / 100})`;
    E.mide.classList.toggle("tehlike", s2.mide > 78);
    E.gonul.classList.toggle("tehlike", s2.gonul < 28);
    const pul = (b, v) => {
      b.querySelector("u").style.transform = `scaleY(${v})`;
    };
    pul(D2.kedi, s2.kedi / s2.kediKap);
    pul(D2.saksi, s2.saksi / s2.saksiKap);
    pul(D2.bahane, s2.sogu / 10);
    if (s2.ders < 0) {
      const g = !O.goruyor() && s2.yemek && !s2.bitti;
      D2.kedi.classList.toggle("firsat", g && !!YEMEK[s2.yemek.id].kedi && s2.kedi < s2.kediKap - 1);
      D2.saksi.classList.toggle("firsat", g && s2.saksi < s2.saksiKap - 1);
      D2.bahane.classList.remove("firsat");
      D2.ye.classList.remove("firsat");
    }
    D2.kedi.classList.toggle("soluk", !!(s2.yemek && !YEMEK[s2.yemek.id].kedi));
    if (s2.bahane) $(".sure b").style.transform = `scaleX(${1 - s2.bahane.t / s2.bahane.sure})`;
  }
  function kare(dt) {
    if (O && (ekran === "oyun" || O.s.bitti)) O.adim(dt);
    if (!O?.s.dur) {
      konusT -= dt;
      serT -= dt;
    }
    if (konusT <= 0 && !$("#balon").hidden) {
      $("#balon").hidden = true;
      konusan = "";
    }
    if (serT <= 0 && !$("#serit").hidden) $("#serit").hidden = true;
    const a = ses.agiz(), kon = konusT > 0.35 ? a >= 0 ? a : 0.25 + 0.5 * Math.abs(Math.sin(V.t * 13)) * (Math.sin(V.t * 5.3) > -0.6 ? 1 : 0) : 0;
    V.kon = konusan === "b" ? kon : 0;
    V.dedeKon = konusan === "dede" ? kon : 0;
    V.komsuKon = konusan === "komsu" ? kon : 0;
    V.ciz(O?.s.dur ? 0 : dt, O ? O.s : null);
    if (O && ekran === "oyun") hudGuncelle(dt);
  }
  var yavas = 0;
  function dongu(t) {
    if (window.__film) return;
    requestAnimationFrame(dongu);
    const dt = Math.min(0.05, (t - son) / 1e3 || 0);
    son = t;
    if (document.hidden) return;
    kare(dt);
    if (dt > 0.03 && t > 4e3) {
      if (++yavas > 90 && (V.kalite || 1) > 0.6) {
        V.kalite = (V.kalite || 1) - 0.2;
        yavas = 0;
        boyut();
      }
    } else yavas = Math.max(0, yavas - 0.5);
  }
  (async () => {
    const pr = document.createElement("div");
    pr.style.cssText = "position:fixed;visibility:hidden;height:env(safe-area-inset-bottom,0px)";
    document.body.append(pr);
    document.documentElement.style.setProperty("--alpx", pr.offsetHeight);
    pr.remove();
    ses.onYukle();
    await yukle2();
    if (K.yarim) {
      const y = K.yarim;
      if (babaBul(y.tip)) {
        K.altin += +y.altin || 0;
        K.toplam += +y.tabak || 0;
        if ((+y.tabak || 0) > (K.rekor[y.tip] || 0)) K.rekor[y.tip] = +y.tabak;
      }
      delete K.yarim;
      kaydet();
    }
    await Promise.race([new Promise((o) => setTimeout(o, 3500)), Promise.all([document.fonts.load("40px Shrikhand", "Yığş"), document.fonts.load('700 20px "Baloo 2"', "Yığş"), document.fonts.load('800 20px "Baloo 2"', "Yığş")])]).catch(() => {
    });
    $$("i[data-s]").forEach((i) => i.append(simge(i.dataset.s)));
    {
      const c = $("#logo").getContext("2d");
      logoCiz(c, 566, 330, 2.42);
    }
    ayarUygula();
    boyut();
    menuAc();
    window.__hazir = true;
    window.__yb = { V, K, kare, basla, kartCiz, menuAc, ac, soyle, kaydet, sonucAc, get O() {
      return O;
    } };
    requestAnimationFrame(dongu);
    reklam.basla();
    reklam.acilisiKapat();
  })();
})();
