/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7e5eb42b'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "5554cbad21abb42f391d179ad4322697"
  }, {
    "url": "pwa-512x512.png",
    "revision": "3903e54b55f82db91c960f15c37a39ae"
  }, {
    "url": "pwa-192x192.png",
    "revision": "639d21c505dfc6fdddbc49b0408e2f87"
  }, {
    "url": "index.html",
    "revision": "b3bed9febf651ab258d0ba22d89672e7"
  }, {
    "url": "icon.png",
    "revision": "c95c6be63157fbba98f7893b1d8707de"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "3d3dcf9f0f95f8def9b759dfe031c3fa"
  }, {
    "url": "fonts/google_sans_flex_semibold.ttf",
    "revision": "6fc936ec351bc889b7899ef123973177"
  }, {
    "url": "fonts/google_sans_flex_medium.ttf",
    "revision": "54ea33d880e6bf2805651d74376cfd92"
  }, {
    "url": "fonts/doto.ttf",
    "revision": "b579108d0498a237c829b6c4f5c1f771"
  }, {
    "url": "assets/workbox-window.prod.es5-BBnX5xw4.js",
    "revision": null
  }, {
    "url": "assets/index-Ct5ukdyA.js",
    "revision": null
  }, {
    "url": "assets/index-BJLBnL0B.css",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "3d3dcf9f0f95f8def9b759dfe031c3fa"
  }, {
    "url": "icon.png",
    "revision": "c95c6be63157fbba98f7893b1d8707de"
  }, {
    "url": "pwa-192x192.png",
    "revision": "639d21c505dfc6fdddbc49b0408e2f87"
  }, {
    "url": "pwa-512x512.png",
    "revision": "3903e54b55f82db91c960f15c37a39ae"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "5554cbad21abb42f391d179ad4322697"
  }, {
    "url": "fonts/doto.ttf",
    "revision": "b579108d0498a237c829b6c4f5c1f771"
  }, {
    "url": "fonts/google_sans_flex_medium.ttf",
    "revision": "54ea33d880e6bf2805651d74376cfd92"
  }, {
    "url": "fonts/google_sans_flex_semibold.ttf",
    "revision": "6fc936ec351bc889b7899ef123973177"
  }, {
    "url": "manifest.webmanifest",
    "revision": "2e951ad2532a5186100cecbde407b6bd"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));

}));
