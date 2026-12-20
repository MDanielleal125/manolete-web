const {defineConfig,devices}=require('@playwright/test');
module.exports=defineConfig({
  testDir:'./tests/browser', timeout:30000, workers:1,
  use:{baseURL:'http://127.0.0.1:4173'},
  projects:[
    {name:'desktop-chromium',use:{...devices['Desktop Chrome']}},
    {name:'android-emulado',use:{...devices['Pixel 7']}},
    {name:'ios-emulado',use:{...devices['iPhone 13'],defaultBrowserType:'webkit'}}
  ],
  webServer:{command:'node server.cjs',url:'http://127.0.0.1:4173',env:{PORT:'4173'},reuseExistingServer:false}
});
