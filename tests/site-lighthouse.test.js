import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  evaluateLighthouseArtifacts,
  formatLighthouseSummary,
  parseLighthouseConfig,
} from "../scripts/site-lighthouse.mjs";

const realConfig = JSON.parse(readFileSync("lighthouserc.json", "utf8"));

function makeLhr(url, overrides = {}) {
  return {
    requestedUrl: url,
    categories: {
      performance: { score: overrides.performance ?? 0.99 },
      accessibility: { score: overrides.accessibility ?? 1 },
      "best-practices": { score: overrides.bestPractices ?? 1 },
      seo: { score: overrides.seo ?? 1 },
    },
    audits: {
      "first-contentful-paint": { numericValue: overrides.fcp ?? 280 },
      "largest-contentful-paint": { numericValue: overrides.lcp ?? 420 },
      "cumulative-layout-shift": { numericValue: overrides.cls ?? 0 },
      "total-blocking-time": { numericValue: overrides.tbt ?? 12 },
      "resource-summary": {
        details: {
          items: [
            { resourceType: "document", transferSize: overrides.document ?? 9000 },
            { resourceType: "stylesheet", transferSize: overrides.stylesheet ?? 95000 },
            { resourceType: "script", transferSize: overrides.script ?? 420000 },
            { resourceType: "total", transferSize: overrides.total ?? 560000 },
          ],
        },
      },
    },
  };
}

function makeGoodRun(config, overridesByUrl = {}) {
  const { urls, numberOfRuns, assertions } = parseLighthouseConfig(config);
  const manifest = [];
  const lhrsByUrl = new Map();
  const assertionResults = [];
  for (const url of urls) {
    const runs = [];
    for (let i = 0; i < numberOfRuns; i += 1) {
      runs.push(makeLhr(url, overridesByUrl[url]));
      manifest.push({ url, jsonPath: `/tmp/lhr-${i}.json` });
    }
    lhrsByUrl.set(url, runs);
    for (const key of Object.keys(assertions)) {
      assertionResults.push({ url, auditId: key, level: "error", passed: true, expected: 0, actual: 0, operator: "<=" });
    }
  }
  return { config, manifest, lhrsByUrl, assertionResults };
}

test("parseLighthouseConfig reads the real lighthouserc.json with all 6 routes and 12 budgets", () => {
  const parsed = parseLighthouseConfig(realConfig);
  assert.equal(parsed.urls.length, 6);
  assert.equal(parsed.numberOfRuns, 3);
  assert.equal(Object.keys(parsed.assertions).length, 12);
});

test("evaluateLighthouseArtifacts passes when all 6 routes meet every category, timing and size budget", () => {
  const report = evaluateLighthouseArtifacts(makeGoodRun(realConfig));
  assert.equal(report.ok, true);
  assert.equal(report.violations.length, 0);
  assert.equal(report.urlsChecked, 6);
  assert.equal(report.runsPerUrl, 3);
  assert.equal(report.assertionCount, 72);
  const summary = formatLighthouseSummary(report);
  assert.match(summary, /Lighthouse budgets: OK/);
  assert.match(summary, /\/theme\/components\/j3button\//);
});

test("evaluateLighthouseArtifacts fails closed on missing route, under-score category, over-budget timing/size, or failed LHCI assertion", () => {
  const missingRoute = makeGoodRun(realConfig);
  missingRoute.lhrsByUrl.delete(realConfig.ci.collect.url[0]);
  const r1 = evaluateLighthouseArtifacts(missingRoute);
  assert.equal(r1.ok, false);
  assert.ok(r1.violations.some((v) => /expected 3 Lighthouse runs, found 0/.test(v)));

  const badPerf = makeGoodRun(realConfig, {
    "http://localhost:4185/theme/tokens/": { performance: 0.72, lcp: 2400, script: 950000 },
  });
  const r2 = evaluateLighthouseArtifacts(badPerf);
  assert.equal(r2.ok, false);
  assert.ok(r2.violations.some((v) => /categories:performance/.test(v)));
  assert.ok(r2.violations.some((v) => /largest-contentful-paint/.test(v)));
  assert.ok(r2.violations.some((v) => /resource-summary:script:size/.test(v)));

  const failedAssertion = makeGoodRun(realConfig);
  failedAssertion.assertionResults[0].passed = false;
  const r3 = evaluateLighthouseArtifacts(failedAssertion);
  assert.equal(r3.ok, false);
  assert.ok(r3.violations.some((v) => /LHCI assertion failed/.test(v)));
});
