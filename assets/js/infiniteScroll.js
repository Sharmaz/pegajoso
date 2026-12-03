const pageRequestTimeoutInMilliseconds = 10000;
const retryDelaysInMilliseconds = [1000, 3000];

class PageLoadError extends Error {
    constructor(message, { isTransient, cause } = {}) {
        super(message, { cause });
        this.name = "PageLoadError";
        this.isTransient = isTransient;
    }
}

function toAbsoluteUrl(possiblyRelativeUrl) {
    return new URL(possiblyRelativeUrl, window.location.href).href;
}

function findPostUrl(post) {
    const postLink = post.querySelector(".post-card-link");

    return postLink ? toAbsoluteUrl(postLink.getAttribute("href")) : null;
}

function wait(delayInMilliseconds) {
    return new Promise((resolve) => setTimeout(resolve, delayInMilliseconds));
}

function waitUntilOnline() {
    return new Promise((resolve) => window.addEventListener("online", resolve, { once: true }));
}

async function fetchPageHtml(pageUrl) {
    let pageResponse;

    try {
        pageResponse = await fetch(pageUrl, { signal: AbortSignal.timeout(pageRequestTimeoutInMilliseconds) });
    } catch (networkError) {
        throw new PageLoadError("Could not reach the next page", { isTransient: true, cause: networkError });
    }

    if (!pageResponse.ok) {
        throw new PageLoadError(`The next page responded with ${pageResponse.status}`, {
            isTransient: pageResponse.status >= 500 || pageResponse.status === 429,
        });
    }

    try {
        return await pageResponse.text();
    } catch (readError) {
        throw new PageLoadError("Could not read the next page", { isTransient: true, cause: readError });
    }
}

async function fetchPage(pageUrl) {
    const pageDocument = new DOMParser().parseFromString(await fetchPageHtml(pageUrl), "text/html");
    const posts = [...pageDocument.querySelectorAll(".post")];

    if (posts.length === 0) {
        throw new PageLoadError("The next page has no posts", { isTransient: false });
    }

    return {
        posts,
        followingPageUrl: pageDocument.querySelector("link[rel=next]")?.getAttribute("href"),
    };
}

async function fetchPageWithRetries(pageUrl) {
    let retriesUsed = 0;

    while (true) {
        try {
            return await fetchPage(pageUrl);
        } catch (pageLoadError) {
            if (!navigator.onLine) {
                await waitUntilOnline();
                continue;
            }

            if (!pageLoadError.isTransient || retriesUsed === retryDelaysInMilliseconds.length) {
                throw pageLoadError;
            }

            await wait(retryDelaysInMilliseconds[retriesUsed]);
            retriesUsed++;
        }
    }
}

export default function startInfiniteScroll() {
    const postFeed = document.querySelector(".post-feed");
    const lastPost = postFeed?.querySelector(".post:last-of-type");
    let nextPageUrl = document.querySelector("link[rel=next]")?.getAttribute("href");

    if (!nextPageUrl || !lastPost) {
        return;
    }

    const loadedPageUrls = new Set();
    const displayedPostUrls = new Set([...postFeed.querySelectorAll(".post")].map(findPostUrl).filter(Boolean));
    let isLoadingPage = false;

    const lastPostObserver = new IntersectionObserver((lastPostIntersections) => {
        const visibleLastPost = lastPostIntersections.find((lastPostIntersection) => lastPostIntersection.isIntersecting)?.target;

        if (!visibleLastPost || isLoadingPage) {
            return;
        }

        lastPostObserver.unobserve(visibleLastPost);
        loadNextPage();
    }, { rootMargin: "150px" });

    async function loadNextPage() {
        const pageUrl = toAbsoluteUrl(nextPageUrl);

        if (loadedPageUrls.has(pageUrl)) {
            return;
        }

        isLoadingPage = true;

        try {
            const { posts, followingPageUrl } = await fetchPageWithRetries(pageUrl);
            const newPosts = posts.filter((post) => !displayedPostUrls.has(findPostUrl(post)));

            loadedPageUrls.add(pageUrl);
            newPosts.map(findPostUrl).filter(Boolean).forEach((postUrl) => displayedPostUrls.add(postUrl));
            postFeed.append(...newPosts);
            nextPageUrl = followingPageUrl;

            if (nextPageUrl) {
                lastPostObserver.observe(postFeed.querySelector(".post:last-of-type"));
            }
        } catch (pageLoadError) {
            console.error(pageLoadError);
        } finally {
            isLoadingPage = false;
        }
    }

    lastPostObserver.observe(lastPost);
}
