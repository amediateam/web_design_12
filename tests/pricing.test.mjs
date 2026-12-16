import {test} from 'node:test';
import assert from 'node:assert/strict';
import {plans,estimateCents,cheapest} from '../src/utils/pricing.ts';
test('free boundary',()=>{assert.equal(estimateCents(plans[0],30),0);assert.equal(estimateCents(plans[0],31),null);});
test('observed example 1000 minutes',()=>{assert.equal(estimateCents(plans[1],1000),16400);assert.equal(estimateCents(plans[2],1000),15400);assert.equal(cheapest(1000).plan.name,'Explorer');});
test('no negative or noninteger input',()=>{for(const v of [-1,NaN,1.5,Infinity,1000001])assert.throws(()=>cheapest(v),RangeError);});
test('included minutes and overage',()=>{assert.equal(estimateCents(plans[3],2000),29900);assert.equal(estimateCents(plans[3],2001),29912);});
