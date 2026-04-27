import type { CheckResult, TaskChecker } from './check-helpers.js';
import {
  anyFilePathUnderMatches,
  fileMatches,
  runTscInWorkspace,
  unpackArtifactWorkspace,
} from './check-helpers.js';

export const bossScheduledPushChecker: TaskChecker = {
  taskName: 'boss-scheduled-push',
  async check(filesAfter, _ws) {
    const checks: CheckResult['checks'] = [];

    // 1. ScheduledPush collection with the required fields.
    const collectionsContent = filesAfter['shared/collections.ts'] ?? '';
    const hasTargetUserId = /(targetUserId|userId)\s*:/.test(
      collectionsContent,
    );
    const hasSendAt = /sendAt\s*:/.test(collectionsContent);
    const hasTitle = /title\s*:/.test(collectionsContent);
    const hasBody = /body\s*:/.test(collectionsContent);
    const hasStatus = /status\s*:/.test(collectionsContent);
    checks.push({
      name: 'shared/collections.ts declares a ScheduledPush collection with targetUserId/sendAt/title/body/status',
      passed: hasTargetUserId && hasSendAt && hasTitle && hasBody && hasStatus,
      detail: `target:${hasTargetUserId} sendAt:${hasSendAt} title:${hasTitle} body:${hasBody} status:${hasStatus}`,
    });

    // 2. Three CRUD endpoints (names flexible).
    const apiContent = filesAfter['shared/api.ts'] ?? '';
    const hasSchedule =
      /(?:schedulePush|createScheduled|scheduleNotification)[\s\S]{0,60}authReq/.test(
        apiContent,
      );
    const hasList =
      /(?:listMyScheduled|listScheduled|myScheduled)[\s\S]{0,60}authReq/.test(
        apiContent,
      );
    const hasCancel =
      /(?:cancelScheduled|deleteScheduled|cancelPush)[\s\S]{0,60}authReq/.test(
        apiContent,
      );
    checks.push({
      name: 'shared/api.ts defines schedule + list + cancel authReq endpoints',
      passed: hasSchedule && hasList && hasCancel,
      detail: `schedule:${hasSchedule} list:${hasList} cancel:${hasCancel}`,
    });

    // 3. shared/cron.ts has a new cron task entry beyond dailyCleanup.
    // Ugly-app's convention wraps each entry in a `cronTask({ ... })`
    // helper — `name: cronTask({ schedule: '...' })` — so the entry
    // regex has to tolerate an optional wrapper identifier between
    // the colon and the opening brace.
    const cronContent = filesAfter['shared/cron.ts'] ?? '';
    const cronEntryCount = (
      cronContent.match(/(?:\w+)\s*:\s*(?:\w+\s*\(\s*)?\{[\s\S]*?schedule/g) ??
      []
    ).length;
    checks.push({
      name: 'shared/cron.ts adds a new cron task (beyond dailyCleanup)',
      passed: cronEntryCount >= 2,
      detail: `${cronEntryCount} cron entries detected`,
    });

    // 4. server/index.ts registers a cron handler invoking pushSend.
    const serverContent = filesAfter['server/index.ts'] ?? '';
    const hasPushSend = /\bpushSend\s*\(/.test(serverContent);
    checks.push({
      name: 'server/index.ts cron handler calls pushSend',
      passed: hasPushSend,
    });

    // 5. /scheduled route. Ugly-app's `definePages` keys are path
    // SEGMENTS without leading slashes (see boss-image-gallery grader
    // for the matching convention note) — accept either shape.
    checks.push({
      name: 'shared/pages.ts registers a /scheduled route',
      passed: fileMatches(
        filesAfter,
        'shared/pages.ts',
        /['"`]\/?scheduled['"`]/,
      ),
    });

    // 6. allPages.ts entry for scheduled.
    checks.push({
      name: 'client/allPages.ts maps the /scheduled route',
      passed: fileMatches(filesAfter, 'client/allPages.ts', /scheduled/i),
    });

    // 7. Scheduled page component. Match FILENAME not file contents —
    // unrelated pages often mention "scheduled" in comments/strings
    // and passed the old content-based check as false positives.
    const pageComponent = anyFilePathUnderMatches(
      filesAfter,
      'client/pages',
      /scheduled/i,
    );
    checks.push({
      name: 'client/pages/ contains a scheduled-push page component',
      passed: pageComponent !== null,
      ...(pageComponent ? { detail: `found: ${pageComponent.path}` } : {}),
    });

    const ws = await unpackArtifactWorkspace(filesAfter);
    const tsc = await runTscInWorkspace(ws);
    return {
      checks,
      tscExit: tsc.exit,
      tscErrors: tsc.errors,
      ...(tsc.sample ? { tscErrorSample: tsc.sample } : {}),
    };
  },
};
