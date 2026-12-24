// Single authoritative Demo / Coach Sandbox gate and non-persistent preview controls.
// While isDemo() is true, storage, persistent store mutations, progression, match history,
// adaptive AI learning, ads, and multiplayer networking are all strictly disabled.

let demoActive = false;
let demoLessonId: string | null = null;
let demoAllowBanter = false;
let demoAllowTts = false;
let demoPreviewLang: string | null = null;

const demoModeListeners = new Set<() => void>();

function notifyDemoListeners(): void {
    demoModeListeners.forEach((cb) => {
        try {
            cb();
        } catch {
            // Ignore listener teardown errors
        }
    });
}

export function isDemo(): boolean {
    return demoActive;
}

export function getActiveDemoLessonId(): string | null {
    return demoActive ? demoLessonId : null;
}

export function isDemoBanterAllowed(): boolean {
    return !demoActive || demoAllowBanter;
}

export function isDemoTtsAllowed(): boolean {
    return !demoActive || demoAllowTts;
}

export function getDemoPreviewLang(): string | null {
    return demoActive ? demoPreviewLang : null;
}

export function setDemoPreviewLang(lang: string | null): void {
    const clean = typeof lang === 'string' && lang.trim() ? lang.trim() : null;
    if (demoPreviewLang === clean) return;
    demoPreviewLang = clean;
    notifyDemoListeners();
}

export function setDemoAudioFlags(opts: { allowBanter?: boolean; allowTts?: boolean }): void {
    const nextBanter = opts.allowBanter ?? demoAllowBanter;
    const nextTts = opts.allowTts ?? demoAllowTts;
    if (nextBanter === demoAllowBanter && nextTts === demoAllowTts) return;
    demoAllowBanter = nextBanter;
    demoAllowTts = nextTts;
    notifyDemoListeners();
}

export function setDemoActive(
    active: boolean,
    opts?: {
        lessonId?: string | null;
        allowBanter?: boolean;
        allowTts?: boolean;
        previewLang?: string | null;
    },
): void {
    const nextActive = Boolean(active);
    const nextLesson = nextActive ? (opts?.lessonId ?? demoLessonId) : null;
    const nextBanter = nextActive ? Boolean(opts?.allowBanter) : false;
    const nextTts = nextActive ? Boolean(opts?.allowTts) : false;
    const nextLang = nextActive
        ? opts?.previewLang !== undefined
            ? opts.previewLang
            : demoPreviewLang
        : null;

    if (
        demoActive === nextActive &&
        demoLessonId === nextLesson &&
        demoAllowBanter === nextBanter &&
        demoAllowTts === nextTts &&
        demoPreviewLang === nextLang
    ) {
        return;
    }

    demoActive = nextActive;
    demoLessonId = nextLesson;
    demoAllowBanter = nextBanter;
    demoAllowTts = nextTts;
    demoPreviewLang = nextLang;
    notifyDemoListeners();
}

export function subscribeDemoMode(cb: () => void): () => void {
    demoModeListeners.add(cb);
    return () => {
        demoModeListeners.delete(cb);
    };
}
