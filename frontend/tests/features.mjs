import { createServer } from 'vite';
import { PDFDocument } from 'pdf-lib';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
const server = await createServer({ configFile: false, resolve: { alias: { '@': path.resolve('src') } }, server: { middlewareMode: true }, appType: 'custom' });
const results=[];
async function check(name, run) { try { await run(); results.push({name,status:'PASS'}); } catch(e) { results.push({name,status:'FAIL',detail:e.message}); } }
try {
 const pdf = await server.ssrLoadModule('/src/controllers/pdfTools.ts');
 const runner = await server.ssrLoadModule('/src/controllers/toolRunner.ts');
 const { TOOLS } = await server.ssrLoadModule('/src/models/tools.ts');
 const doc=await PDFDocument.create(); for(let i=0;i<3;i++)doc.addPage([200+i*10,300]);
 const source=new File([await doc.save()],'sample.pdf',{type:'application/pdf'});
 async function load(blob){return PDFDocument.load(await blob.arrayBuffer());}
 await check('PDF page count',async()=>assert.equal(await pdf.pdfPageCount(source),3));
 await check('Merge PDFs',async()=>assert.equal((await load(await pdf.mergePdfs([source,source]))).getPageCount(),6));
 await check('Extract pages',async()=>assert.equal((await load(await pdf.pickPages(source,[1]))).getPage(0).getWidth(),210));
 await check('Reorder pages',async()=>assert.deepEqual((await load(await pdf.pickPages(source,[2,0,1]))).getPages().map(p=>p.getWidth()),[220,200,210]));
 await check('Split PDF',async()=>{const parts=await pdf.splitPdfAt(source,1);assert.equal((await load(parts[0])).getPageCount(),1);assert.equal((await load(parts[1])).getPageCount(),2);});
 await check('Rotate PDF',async()=>assert.equal((await load(await pdf.rotatePdf(source,90))).getPage(0).getRotation().angle,90));
 await check('Page numbers',async()=>assert.equal((await load(await pdf.addPageNumbers(source))).getPageCount(),3));
 await check('Page range parsing',async()=>assert.deepEqual(runner.parseRanges('1-2, 3',3),[0,1,2]));
 const zip=await server.ssrLoadModule('/src/controllers/zip.ts');
 await check('Files to ZIP',async()=>{const blob=await zip.zipFiles([{name:'hello.txt',data:new Blob(['hello'])}]);assert.equal(new DataView(await blob.arrayBuffer()).getUint32(0,true),0x04034b50);});
 await check('Split single-page PDF rejects invalid operation',async()=>{const d=await PDFDocument.create();d.addPage();await assert.rejects(pdf.splitPdfAt(new File([await d.save()],'one.pdf'),1));});
 const textPdf=await server.ssrLoadModule('/src/controllers/textPdf.ts');
 await check('Text to PDF',async()=>assert.ok((await load(await textPdf.textToPdfBlob('Sample text for testing','Sample'))).getPageCount()>=1));
 const office=await server.ssrLoadModule('/src/controllers/office.ts');
 await check('Word document creation',async()=>{const blob=office.docxFromText('Sample',['Testing a paragraph']);assert.equal(new DataView(await blob.arrayBuffer()).getUint32(0,true),0x04034b50);});
 for(const route of ['/', '/files', '/recent', '/tools', '/scan', '/open', '/compress', '/settings', '/trash', '/account', '/auth', '/ai', '/admin']) {
 await check(`Screen HTTP response ${route}`, async()=>{const response=await fetch(`http://localhost:3001${route}`);assert.equal(response.status,200);assert.match(response.headers.get('content-type')||'',/text\/html/);});
 }
 const exportModule=await server.ssrLoadModule('/src/controllers/pdf.ts');
 for(const [mime,ext] of [['image/png','png'],['image/webp','webp'],['image/jpeg','jpg']]) await check(`Image export ${mime}`,async()=>assert.equal(exportModule.imageFilename('sample.png',mime),`sample.${ext}`));
 for(const tool of TOOLS) {
 await check(`${tool.label}: available handler or screen`,async()=>assert.ok(tool.to || tool.input === 'doc' || runner.TOOL_HANDLERS[tool.id]));
 if(runner.TOOL_HANDLERS[tool.id] && ['pdf','pdfs','image','images','docx','files'].includes(tool.input)) await check(`${tool.label}: missing input`,async()=>assert.rejects(runner.runTool(tool.id,{files:[],values:{}}),/Choose a file/));
 }
 await check('ZIP fallback without deflate-raw support',async()=>{
 const original=globalThis.CompressionStream;
 try { globalThis.CompressionStream=class { constructor(){throw new Error('unsupported');} }; const result=await zip.zipFiles([{name:'sample.txt',data:new Blob(['test'])}]);assert.equal(new DataView(await result.arrayBuffer()).getUint32(0,true),0x04034b50); } finally { globalThis.CompressionStream=original; }
 });
 await check('Empty long-image input rejected',async()=>assert.rejects(pdf.stitchLongImage([]),/No pages/));
 await check('Oversized long-image input rejected',async()=>assert.rejects(pdf.stitchLongImage([{image:'',width:2000,height:50000}]),/Too many pages/));
 for(const value of ['1-9999999999','0','abc','1.5','']) await check(`Invalid range rejected: ${value || 'empty'}`,async()=>assert.throws(()=>runner.parseRanges(value,3)));
 await check('PDF compression preserves vector page geometry',async()=>{const result=await pdf.compressPdf(source);const restored=await load(result);assert.equal(restored.getPageCount(),3);assert.deepEqual(restored.getPages().map(p=>p.getWidth()),[200,210,220]);assert.ok(result.size<=source.size);});
 const ocrModel=await server.ssrLoadModule('/src/models/ocr.ts');
 for(const language of ocrModel.OCR_LANGUAGES) await check(`OCR language accepted: ${language.label}`,async()=>assert.equal(ocrModel.validateOcrLanguage(language.value),language.value));
 await check('Invalid OCR language rejected',async()=>assert.throws(()=>ocrModel.validateOcrLanguage('../invalid')));
 const lines=['# Feature test results','',...results.map(r=>`- **${r.status}** ${r.name}${r.detail?`: ${r.detail}`:''}`),'','## Feature inventory','',...TOOLS.map(t=>`- ${t.label}: ${results.some(r=>r.name.toLowerCase()===t.label.toLowerCase()&&r.status==='PASS')?'Processing test passed; UI untested':'UI/browser test blocked; not certified'}`),'','Backend tests run separately. Browser automation host unavailable. No phone used. AI calls, checkout, ads and external services are not certified.'];
 await writeFile('docs/FEATURE_TEST_RESULTS.md',lines.join('\n')+'\n');
 console.log(JSON.stringify(results,null,2));
 if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
} finally { await server.close(); }
