// map.ready(): the promise form of onBuild() and onError().

/**
 * Tracks whether the current build of a map has finished or failed. Promises are only made when asked for, so a map
 * whose ready() nobody calls cannot leave an unhandled rejection.
 */
export function createReadiness() {
    let done = false
    let failure
    let waiting = []

    const settle = (outcome) => {
        const callers = waiting
        waiting = []
        callers.forEach(outcome)
    }

    return {
        /** A new build starts: callers still waiting wait for this one instead. */
        reset() {
            done = false
            failure = undefined
        },
        succeed(value) {
            if (done || failure) return
            done = true
            settle((caller) => caller.resolve(value))
        },
        /** @param {{type: string, message: string, cause?: *}} error what onError() is given */
        fail(error) {
            if (done || failure) return
            failure = Object.assign(new Error(error.message), error)
            settle((caller) => caller.reject(failure))
        },
        promise(value) {
            if (done) return Promise.resolve(value)
            if (failure) return Promise.reject(failure)
            return new Promise((resolve, reject) => waiting.push({ resolve, reject }))
        },
    }
}

/** Whether an error reported through onError() means that the map will not finish building. */
export const stopsTheBuild = (error) => error.type === 'geometry' || error.type === 'render' || !!error.statKey
