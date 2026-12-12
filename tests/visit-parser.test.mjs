import {test} from 'node:test';
import assert from 'node:assert/strict';
import {eventDetails,shouldRecord} from '../lib/visit-parser.mjs';
const req=(headers={},path='/brochure',method='GET')=>new Request('https://files.telegrapher.com'+path,{headers,method});
test('Safari macOS, encoded Turkish city and QR tag',()=>{
 const d=eventDetails(req({'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15','x-vercel-ip-country':'TR','x-vercel-ip-country-region':'34','x-vercel-ip-city':'%C4%B0stanbul','x-vercel-ip-timezone':'Europe/Istanbul','accept-language':'tr-TR,tr;q=0.9'},'/brochure?src=qr'));
 assert.equal(d.browser,'Safari');assert.equal(d.browserVersion,'18.5');assert.match(d.os,/Mac/i);assert.equal(d.country,'TR');assert.equal(d.city,'İstanbul');assert.equal(d.tz,'Europe/Istanbul');assert.equal(d.language,'tr-TR');assert.equal(d.source,'QR tagged');assert.equal(d.traffic,'Browser reported');
});
test('mobile Chrome and download request',()=>{
 const d=eventDetails(req({'user-agent':'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36','x-vercel-ip-country':'DE'},'/brochure?download=1'),206);
 assert.equal(d.device,'Mobile');assert.match(d.browser,/Chrome/i);assert.equal(d.os,'Android');assert.equal(d.action,'Download request');assert.equal(d.status,206);assert.equal(d.geoQuality,'Country only');
});
test('unknown data never becomes desktop, test and bot classified separately',()=>{
 const d=eventDetails(req({},'/brochure?src=qa'));assert.equal(d.device,'Not reported');assert.equal(d.country,null);assert.equal(d.traffic,'Declared test');assert.equal(d.agentQuality,'Unavailable');
 assert.equal(eventDetails(req({'user-agent':'curl/8.5.0'})).traffic,'Likely automated');
 assert.equal(eventDetails(req({'user-agent':'CustomClient/1.0'})).traffic,'Unclassified');
});
test('referrer reduced to hostname and request counting excludes HEAD, follow-up ranges, prefetch',()=>{
 assert.equal(eventDetails(req({referer:'https://example.com/path?email=private@example.com'})).ref,'example.com');
 assert.equal(shouldRecord(req({},'/brochure','HEAD')),false);
 assert.equal(shouldRecord(req({range:'bytes=20-50'})),false);
 assert.equal(shouldRecord(req({range:'bytes=0-10'})),true);
 assert.equal(shouldRecord(req({'sec-purpose':'prefetch'})),false);
});
