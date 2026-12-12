import assert from 'node:assert/strict';

class Events {
  listeners = new Map();
  addEventListener(type, listener, options = {}) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(listener);
    options.signal?.addEventListener('abort', () => this.listeners.get(type).delete(listener), { once: true });
  }
  emit(type, event = {}) { [...(this.listeners.get(type) || [])].forEach(listener => listener(event)); }
  count(type) { return this.listeners.get(type)?.size || 0; }
}
const preferences = new Map();
globalThis.matchMedia = query => {
  if (!preferences.has(query)) {
    const media = new Events();
    media.matches = false;
    media.change = matches => { media.matches = matches; media.emit('change', { matches }); };
    preferences.set(query, media);
  }
  return preferences.get(query);
};
const calls = [];
const element = selector => Object.assign(new Events(), {
  selector, hidden: false, children: [], classes: new Set(),
  get classList() { return { add: name => this.classes.add(name), remove: name => this.classes.delete(name), contains: name => this.classes.has(name) }; },
  setAttribute(name, value) { (this.attributes ||= {})[name] = value; },
  focus() { document.activeElement = this; },
  contains(child) { return this.children.includes(child); },
  getBoundingClientRect() { return { height: this.open ? 180 : 40 }; },
  querySelector(query) { return this.queries?.[query] || null; },
  matches(query) { return this.selector === query; },
  closest(query) { return query === '[hidden]' ? (this.hidden ? this : null) : this.parent; },
  querySelectorAll(query) { return this.lists ? this.lists[query] || [] : this.children; },
  animate(frames, options) {
    const animation = { element: this, frames, options, canceled: false, cancel() { this.canceled = true; } };
    calls.push(animation);
    return animation;
  }
});
const title = element('.page-intro h1');
const project = element('.project');
project.children = [element('.project-visual'), element('.project-copy')];
const timeline = element('.timeline>li');
const award = element('.awards-list>div');
const publication = element('.publication');
const education = element('.education-list>div');
const credentials = element('.credentials>summary');
const contact = element('.contact-section>h2');
const contactCopy = element('.contact-section>p:not(.eyebrow)');
const contactLinks = element('.contact-links');
const highlight = element('.home-highlights>a');
const quote = element('.quote-bookmark blockquote');
const mark = element('.quote-mark');
const rule = element('.bookmark-rule');
quote.parent = { querySelector(selector) { return selector === '.quote-mark' ? mark : rule; } };
let targets = [title, project, timeline, award, publication, education, credentials, contact, contactCopy, contactLinks, highlight, quote];
globalThis.getComputedStyle = element => ({ opacity: '.15', rotate: element.rotation || 'none', strokeDasharray: '2px, 12px', strokeDashoffset: '0px' });
globalThis.document = new Events();
document.hidden = false;
document.body = { dataset: { page: 'home' } };
document.querySelectorAll = selector => targets.filter(target => selector.split(',').includes(target.selector));
globalThis.window = new Events();
const observers = [];
class Observer {
  targets = new Set();
  constructor(callback) { this.callback = callback; observers.push(this); }
  observe(target) { this.targets.add(target); }
  unobserve(target) { this.targets.delete(target); }
  disconnect() { this.disconnected = true; this.targets.clear(); }
  emit(targets) { this.callback(targets.map(target => ({ target, isIntersecting: true }))); }
}
globalThis.IntersectionObserver = Observer;
window.IntersectionObserver = Observer;

const { initReveals, initDisclosures, tween, cancelMotion, reduced } = await import('../dist/assets/motion.js');
const baseReducedListeners = reduced.count('change');
const dispose = initReveals();
const compact = [...preferences.entries()].find(([query]) => query.includes('max-width: 800px'))[1];
const first = observers.at(-1);
assert.equal(first.targets.size, targets.length, 'Every requested section has a reveal target');
assert.equal(calls.length, 0, 'Content stays static and readable until it intersects');
tween(project, [{ translate: '0 8px' }, { translate: '0 0' }]);
const filterAnimation = calls.at(-1);
first.emit([title, project, timeline, award]);
const titleAnimation = calls.find(call => call.element === title);
assert.equal(titleAnimation.frames[0].translate, '0 40px');
assert.equal(titleAnimation.options.duration, 700);
assert.ok(!filterAnimation.canceled, 'A project reveal must not cancel the functional filter animation');
assert.equal(calls.filter(call => call.element === project).length, 1);
for (const child of project.children) {
  const animation = calls.find(call => call.element === child);
  assert.equal(animation.frames[0].translate, '0 32px');
  assert.equal(animation.options.duration, 650);
  assert.equal(animation.options.delay, 80);
  assert.ok(!('transform' in animation.frames[0]), 'Reveal translation leaves CSS hover transforms free');
}
assert.equal(calls.find(call => call.element === timeline).options.delay, 160);
assert.equal(calls.find(call => call.element === award).options.delay, 160, 'Stagger is capped at 160ms');
const count = calls.length;
first.emit([title, project]);
assert.equal(calls.length, count, 'Each target reveals only once');

first.emit([quote]);
assert.equal(calls.find(call => call.element === quote).frames[0].translate, '0 28px');
assert.equal(calls.find(call => call.element === quote).options.duration, 700);
assert.equal(calls.find(call => call.element === mark).frames[1].opacity, '.15', 'Decoration preserves its CSS opacity');
assert.equal(calls.find(call => call.element === rule).frames[0].transform, 'scaleX(0)');
assert.ok(calls.find(call => call.element === rule).options.delay > 0);
const beforeHide = calls.length;
document.hidden = true;
document.emit('visibilitychange');
assert.ok(first.disconnected);
assert.ok(calls.filter(call => call !== filterAnimation).every(call => call.canceled), 'Hiding releases all reveal fills');
assert.ok(!filterAnimation.canceled, 'Reveal suspension must not cancel unrelated UI transitions');
first.emit([publication]);
assert.equal(calls.length, beforeHide, 'Disconnected observer callbacks cannot restart animation');
document.hidden = false;
document.emit('visibilitychange');
const resumed = observers.at(-1);
assert.ok(!resumed.targets.has(title));
assert.ok(resumed.targets.has(publication));
publication.hidden = true;
resumed.emit([publication]);
assert.equal(calls.length, beforeHide, 'A filtered-out publication is not revealed by a stale intersection');
publication.hidden = false;
resumed.emit([publication]);
assert.equal(calls.at(-1).element, publication);
reduced.change(true);
assert.ok(calls.at(-1).canceled);
assert.ok(resumed.disconnected);
const reducedCount = calls.length;
resumed.emit([education]);
assert.equal(calls.length, reducedCount);
reduced.change(false);
assert.ok(observers.at(-1).targets.has(education));
assert.ok(!observers.at(-1).targets.has(publication));

compact.change(true);
const mobile = observers.at(-1);
mobile.emit([education, credentials, contact]);
const mobileCalls = calls.slice(-3);
mobileCalls.forEach(call => {
  assert.equal(call.frames[0].translate, '0 12px');
  assert.ok(call.options.duration + call.options.delay <= 500, 'Mobile timing includes stagger in its 500ms budget');
});
window.emit('pagehide');
assert.ok(mobile.disconnected);
assert.ok(mobileCalls.every(call => call.canceled));
const observerCount = observers.length;
compact.change(false);
assert.equal(observers.length, observerCount, 'Cached pages remain suspended until pageshow');
window.emit('pageshow', { persisted: true });
const restored = observers.at(-1);
assert.ok(restored.targets.has(contactLinks));
assert.ok(!restored.targets.has(education));
restored.emit([contactLinks]);
const completed = calls.at(-1);
completed.onfinish();
assert.ok(completed.canceled, 'Completed reveals release their CSS ownership');
dispose();
assert.ok(restored.disconnected);
assert.equal(window.count('pagehide'), 0);
assert.equal(window.count('pageshow'), 0);
assert.equal(document.count('visibilitychange'), 0);
assert.equal(reduced.count('change'), baseReducedListeners);
assert.equal(compact.count('change'), 0);
cancelMotion(project);

compact.change(true);
const disposeMobile = initReveals();
observers.at(-1).emit([quote]);
calls.slice(-3).forEach(call => assert.ok(call.options.duration + call.options.delay <= 500));
assert.equal(calls.at(-3).frames[0].translate, '0 14px');
disposeMobile();
const originalTitleBounds = title.getBoundingClientRect;
title.getBoundingClientRect = () => ({ top: 100, bottom: 170, height: 70 });
window.innerHeight = 844;
const stopFirstTitle = initReveals();
const immediateTitle = calls.at(-1);
assert.equal(immediateTitle.element, title, 'The visible heading starts immediately after presentation');
assert.equal(immediateTitle.options.duration, 680);
const firstTitleCalls = calls.length;
observers.at(-1).emit([title]);
assert.equal(calls.length, firstTitleCalls, 'An observer callback cannot replay the first heading');
stopFirstTitle();
title.getBoundingClientRect = originalTitleBounds;
delete window.IntersectionObserver;
const unsupportedCount = observers.length;
initReveals()();
assert.equal(observers.length, unsupportedCount, 'Unsupported browsers retain ordinary visible content');
console.log('Reveals: scope, one-shot timing, filter isolation, quote choreography, mobile budget, visibility, preferences, bfcache, and cleanup passed.');

// Non-home groups observe structural parents but animate independent content layers.
window.IntersectionObserver = Observer;
compact.change(false);
document.body.dataset.page = 'work';
calls.length = 0;
const scenery = element('.page-scenery'), ordinal = element('.page-ordinal');
scenery.rotation = '-25deg';
const visual = element('.project-visual'), copy = element('.project-copy');
const path = element('.map-path'); path.getTotalLength = () => 120;
project.queries = { '.project-visual': visual, '.project-copy': copy };
project.lists = { '.focus-orbit path,.focus-orbit circle,.specimen-focus path,.map-path,.vision-art path': [path] };
const date = element('.timeline-date'), summary = element('summary'), paragraph = element('p'), related = element('a');
timeline.queries = { '.timeline-date': date, summary };
timeline.lists = { 'details[open] .disclosure-content > p,details[open] .disclosure-content > a': [paragraph, related] };
const symbol = element('.award-symbol'), awardText = element('h3');
award.queries = { '.award-symbol': symbol }; award.lists = { ':scope > :not(.award-symbol)': [awardText] };
const pubIndex = element('.pub-index'), pubMain = element('.pub-main');
publication.queries = { '.pub-index': pubIndex, '.pub-main': pubMain };
education.children = [element('span'), element('strong'), element('p')];
const credential = element('.credentials'), credentialSummary = element('summary'), credentialRow = element('li');
credential.open = true; credential.queries = { summary: credentialSummary }; credential.lists = { '.disclosure-content > ul > li': [credentialRow] };
const orbits = [element('orbit-1'), element('orbit-2')];
quote.parent.querySelectorAll = () => orbits;
targets = [title, scenery, ordinal, project, timeline, award, publication, education, credential, quote];
const stopNonHome = initReveals();
const nonHome = observers.at(-1);
assert.equal(nonHome.targets.size, targets.length);
tween(project, [{ translate: '0 8px' }, { translate: '0 0' }]);
const filter = calls.at(-1);
nonHome.emit(targets);
const byElement = node => calls.find(call => call.element === node);
assert.equal(byElement(title).frames[0].translate, '0 56px');
assert.equal(byElement(title).options.duration, 800);
assert.equal(byElement(scenery).frames[0].rotate, '-37deg');
assert.equal(byElement(scenery).frames[1].rotate, '-25deg', 'Decoration settles to its authored CSS rotation before releasing WAAPI');
assert.equal(byElement(ordinal).frames[1].rotate, '0deg');
assert.equal(byElement(ordinal).frames[0].scale, '.8');
assert.equal(byElement(visual).frames[0].translate, '-48px 0px');
assert.equal(byElement(copy).frames[0].translate, '32px 0px');
assert.ok(byElement(copy).options.delay > byElement(visual).options.delay);
assert.ok(!filter.canceled);
assert.equal(byElement(path).frames[0].strokeDashoffset, '120');
assert.equal(byElement(path).frames.at(-1).strokeDasharray, '2px, 12px', 'Line drawing restores the authored dash pattern');
assert.ok(timeline.classList.contains('is-reached'));
assert.ok(!byElement(timeline), 'Timeline parent must not duplicate its children movement');
assert.ok(byElement(date).options.delay < byElement(summary).options.delay);
assert.ok(byElement(summary).options.delay < byElement(paragraph).options.delay);
assert.equal(byElement(symbol).frames[0].rotate, '-30deg');
assert.ok(byElement(awardText));
assert.ok(!byElement(publication));
assert.ok(byElement(pubIndex).options.delay < byElement(pubMain).options.delay);
assert.ok(education.children.every(byElement));
assert.ok(byElement(credentialSummary) && byElement(credentialRow));
assert.equal(byElement(orbits[0]).frames[0].translate, '-24px 0');
assert.equal(byElement(orbits[1]).frames[0].translate, '24px 0');
const started = calls.length; nonHome.emit(targets); assert.equal(calls.length, started);

// New functional animation ownership must survive suspension of the preceding reveal.
tween(paragraph, [{ opacity: 0 }, { opacity: 1 }]);
const replacement = calls.at(-1);
document.hidden = true; document.emit('visibilitychange');
assert.ok(!replacement.canceled, 'Reveal cleanup must not cancel a replacement disclosure animation');
assert.ok(timeline.classList.contains('is-reached'), 'Reached timeline lines stay reached after suspension');
document.hidden = false; document.emit('visibilitychange');
assert.equal(observers.at(-1).targets.size, 0);
stopNonHome(); cancelMotion(project); cancelMotion(paragraph);

compact.change(true); calls.length = 0;
const stopCompact = initReveals(); observers.at(-1).emit(targets);
assert.equal(byElement(title).options.duration, 680, 'The mobile title gets its full reading beat');
calls.filter(call => call.element !== title).forEach(call => assert.ok(call.options.duration + call.options.delay <= 500, 'Secondary compact groups keep their 500ms budget'));
assert.equal(byElement(title).frames[0].translate, '0 28px');
assert.equal(byElement(visual).frames[0].translate, '-24px 0px');
assert.equal(byElement(copy).frames[0].translate, '16px 0px');
assert.equal(byElement(orbits[0]).frames[0].translate, '-12px 0');
stopCompact(); compact.change(false);
calls.length = 0;
const originalMatches = project.matches;
project.matches = query => query === '.project:nth-child(even)' || originalMatches.call(project, query);
const stopEven = initReveals(); observers.at(-1).emit([project]);
assert.equal(byElement(visual).frames[0].translate, '48px 0px', 'Even project visuals enter from the opposite side');
assert.equal(byElement(copy).frames[0].translate, '-32px 0px', 'Even project copy follows the alternating layout');
stopEven(); project.matches = originalMatches;

// Disclosure choreography is interruptible and always settles native open/inert semantics.
const details = element('.timeline details'); details.dataset = {}; details.open = false;
const disclosureSummary = element('summary'), content = element('.disclosure-content');
const bodyCopy = element('p'), bodyLink = element('a'); content.children = [bodyCopy, bodyLink];
content.lists = { ':scope > p,:scope > a,:scope > ul > li': content.children };
details.queries = { summary: disclosureSummary, '.disclosure-content': content };
targets = [details]; calls.length = 0;
const stopDisclosure = initDisclosures();
const click = () => disclosureSummary.emit('click', { preventDefault() {} });
assert.equal(content.inert, true);
click();
assert.equal(details.open, true); assert.equal(content.inert, false);
assert.equal(byElement(bodyCopy).options.duration, 320);
assert.ok(byElement(bodyLink).options.delay > byElement(bodyCopy).options.delay);
const firstOpen = byElement(details), firstText = byElement(bodyCopy);
document.activeElement = bodyLink;
click();
assert.ok(firstOpen.canceled && firstText.canceled);
assert.equal(content.inert, true);
assert.equal(document.activeElement, disclosureSummary, 'Closing moves focus out of inert content');
const closing = calls.at(-1);
click();
assert.ok(closing.canceled);
closing.onfinish();
assert.equal(details.open, true, 'An interrupted close cannot shut a reopened disclosure');
window.emit('pagehide');
assert.equal(details.open, true);
assert.ok(!details.classList.contains('disclosure-moving'));
click();
reduced.change(true);
assert.equal(details.open, false);
assert.equal(content.inert, true);
click();
assert.equal(details.open, true);
assert.ok(!details.classList.contains('disclosure-moving'));
stopDisclosure(); reduced.change(false);
console.log('Non-home reveals: independent groups, SVG restoration, permanent timeline progress, ownership, compact budget, and interrupted disclosures passed.');
