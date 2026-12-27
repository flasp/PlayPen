// Only on the website, never in the Android app: offline play, and what iPhones need.
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
navigator.storage?.persist?.().catch(()=>{});   // asks the browser not to clear the drawings when space runs low
document.addEventListener('gesturestart',e=>e.preventDefault());   // Safari ignores user-scalable=no
document.addEventListener('touchend',()=>{if(ac&&ac.state!=='running')ac.resume().catch(()=>{})},true);   // iOS stops the sound after a call or an app switch, and only a finished touch may restart it
