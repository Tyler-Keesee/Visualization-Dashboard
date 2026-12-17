const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});let errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  assert.equal(await page.locator('#count').innerText(),'6');
  await page.locator('#search').fill('north');assert.equal(await page.locator('#total').innerText(),'160');
  await page.locator('#sort').selectOption('asc');assert.equal(await page.locator('#rows tr:first-child td:last-child').innerText(),'40');
  await page.locator('#csv').setInputFiles({name:'test.csv',mimeType:'text/csv',buffer:Buffer.from('label,value\n"<img src=x onerror=alert(1)>",8\nA,-3')});
  await page.waitForFunction(()=>document.querySelector('#count').textContent==='2');
  assert.equal(await page.locator('#total').innerText(),'5');assert.equal(await page.locator('#rows img').count(),0);
  const download=page.waitForEvent('download');await page.locator('#export').click();assert.equal((await download).suggestedFilename(),'filtered-data.csv');
  await page.locator('#csv').setInputFiles({name:'bad.csv',mimeType:'text/csv',buffer:Buffer.from('label,value\na,NaN')});
  await page.waitForFunction(()=>document.querySelector('#status').classList.contains('error'));assert.equal(await page.locator('#count').innerText(),'2');
  await page.setViewportSize({width:320,height:600});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator('#sample').click();assert.equal(await page.locator('#count').innerText(),'6');
  assert.deepEqual(errors,[]);console.log('Chromium file-URL smoke test passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
