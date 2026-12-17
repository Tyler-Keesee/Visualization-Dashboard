const {test}=require('node:test');
const assert=require('node:assert/strict');
const {parseCSV,summarize,filtered,toCSV}=require('../dashboard.js');
test('quoted fields, BOM, CRLF, decimals and duplicate labels',()=>{
 const rows=parseCSV('\uFEFFlabel,value\r\n"North, Inc.",12.5\r\n"North, Inc.",-2.5\r\n"Quote ""A""",.5\r\n');
 assert.deepEqual(rows,[{label:'North, Inc.',value:12.5},{label:'North, Inc.',value:-2.5},{label:'Quote "A"',value:.5}]);
 assert.deepEqual(summarize(rows).groups,[['North, Inc.',10],['Quote "A"',.5]]);
 assert.equal(summarize(rows).total,10.5);
});
test('malformed, invalid and oversized inputs fail',()=>{
 for(const bad of ['no,header','label,value\n"x,1','label,value\nx,NaN','label,value\nx,','label,value\nx,12oops','label,value\nx,1000000000001','label,value\n"foo"x,1','label,value\nx,1,2'])assert.throws(()=>parseCSV(bad));
 assert.throws(()=>parseCSV('label,value\n'+'x,1\n'.repeat(5001)));
});
test('filter, sort, empty summary and safe spreadsheet export',()=>{
 const rows=parseCSV('label,value\nx,5\nX,-2\ny,3');
 assert.deepEqual(filtered(rows,'x','asc').map(r=>r.value),[-2,5]);
 assert.equal(summarize([]).average,0);
 assert.equal(toCSV([{label:'=1+1',value:-2},{label:'a,"b"',value:3}]),'label,value\r\n"\'=1+1",-2\r\n"a,""b""",3\r\n');
 assert.equal(rows[0].value,5);
});
