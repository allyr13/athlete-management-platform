export default function ClassSchedulesLoading() {

  return (
    <main
      aria-busy="true"
      aria-label="Loading class schedules"
      className="mx-auto w-full max-w-400 space-y-6 p-4 sm:p-6 lg:p-8"
    >

      <div className="animate-pulse space-y-6">

        {/* PAGE HEADER */}

        <div className="space-y-3">

          <div className="h-3 w-36 rounded bg-border" />

          <div className="h-8 w-56 rounded bg-border" />

          <div className="h-4 w-full max-w-sm rounded bg-border" />

        </div>


        {/* ACADEMIC TERM */}

        <div className="flex items-center gap-4 rounded-xl border border-border bg-surface p-5">

          <div className="size-14 shrink-0 rounded-xl bg-border" />

          <div className="flex-1 space-y-3">

            <div className="h-3 w-32 rounded bg-border" />

            <div className="h-5 w-40 rounded bg-border" />

            <div className="h-3 w-full max-w-56 rounded bg-border" />

          </div>

        </div>


        {/* OVERVIEW STATISTICS */}

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

          {Array.from(
            { length: 4 },
            (_, index) => (

              <div
                key={index}
                className="space-y-4 rounded-xl border border-border bg-surface p-5"
              >

                <div className="flex items-center justify-between gap-2">

                  <div className="h-3 w-24 rounded bg-border" />

                  <div className="size-10 shrink-0 rounded-lg bg-border" />

                </div>

                <div className="h-7 w-12 rounded bg-border" />

                <div className="h-3 w-full rounded bg-border" />

              </div>

            )
          )}

        </div>


        {/* COVERAGE CARD */}

        <div className="space-y-5 rounded-xl border border-border bg-surface p-5">

          <div className="flex justify-between gap-4">

            <div className="space-y-3">

              <div className="h-5 w-44 rounded bg-border" />

              <div className="h-3 w-56 max-w-full rounded bg-border" />

            </div>

            <div className="h-7 w-14 rounded bg-border" />

          </div>

          <div className="h-3 w-full rounded-full bg-border" />

          <div className="h-3 w-40 rounded bg-border" />

          <div className="h-12 rounded-lg bg-background" />

        </div>


        {/* ADDITIONAL STATISTICS */}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

          {Array.from(
            { length: 3 },
            (_, index) => (

              <div
                key={index}
                className="space-y-3 rounded-xl border border-border bg-surface p-4"
              >

                <div className="h-3 w-28 rounded bg-border" />

                <div className="h-6 w-12 rounded bg-border" />

                <div className="h-3 w-full rounded bg-border" />

              </div>

            )
          )}

        </div>


        {/* TAB NAVIGATION */}

        <div className="flex gap-6 border-b border-border pb-4">

          <div className="h-5 w-32 rounded bg-border" />

          <div className="h-5 w-40 rounded bg-border" />

        </div>


        {/* SEARCH AND FILTERS */}

        <div className="space-y-4 rounded-xl border border-border bg-surface p-5">

          <div className="h-11 rounded-lg bg-background" />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

            {Array.from(
              { length: 3 },
              (_, index) => (

                <div
                  key={index}
                  className="h-10 rounded-lg bg-background"
                />

              )
            )}

          </div>

        </div>


        {/* ATHLETE CARDS */}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">

          {Array.from(
            { length: 6 },
            (_, index) => (

              <div
                key={index}
                className="space-y-4 rounded-xl border border-border bg-surface p-4"
              >

                <div className="flex items-center gap-3">

                  <div className="size-12 shrink-0 rounded-xl bg-border" />

                  <div className="flex-1 space-y-2">

                    <div className="h-4 w-32 rounded bg-border" />

                    <div className="h-3 w-24 rounded bg-border" />

                  </div>

                </div>

                <div className="grid grid-cols-3 gap-3 border-y border-border py-3">

                  {Array.from(
                    { length: 3 },
                    (_, statisticIndex) => (

                      <div
                        key={statisticIndex}
                        className="space-y-2"
                      >

                        <div className="h-3 w-12 rounded bg-border" />

                        <div className="h-5 w-8 rounded bg-border" />

                      </div>

                    )
                  )}

                </div>

                <div className="h-3 w-28 rounded bg-border" />

              </div>

            )
          )}

        </div>

      </div>

      <span className="sr-only">
        Loading team academic schedules.
      </span>

    </main>
  );
}