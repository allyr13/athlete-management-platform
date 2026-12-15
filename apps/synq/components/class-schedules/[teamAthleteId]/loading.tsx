export default function AthleteClassScheduleLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading athlete class schedule"
      className="mx-auto w-full max-w-400 space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
    >
      <div className="animate-pulse space-y-6">

        {/* BACK NAVIGATION */}

        <div className="h-4 w-40 rounded bg-border" />


        {/* PAGE HEADER */}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="h-3 w-32 rounded bg-border" />

            <div className="h-8 w-64 max-w-full rounded bg-border" />

            <div className="h-4 w-80 max-w-full rounded bg-border" />
          </div>

          <div className="h-10 w-28 rounded-lg bg-border" />
        </div>


        {/* ATHLETE INFORMATION */}

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-4">
            <div className="size-16 shrink-0 rounded-xl bg-border" />

            <div className="flex-1 space-y-3">
              <div className="h-5 w-40 max-w-full rounded bg-border" />

              <div className="h-4 w-28 rounded bg-border" />

              <div className="flex gap-2">
                <div className="h-6 w-10 rounded bg-border" />

                <div className="h-6 w-16 rounded bg-border" />

                <div className="h-6 w-14 rounded bg-border" />
              </div>
            </div>
          </div>
        </div>


        {/* ACADEMIC TERM */}

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-3">
            <div className="size-11 shrink-0 rounded-xl bg-border" />

            <div className="space-y-2">
              <div className="h-3 w-32 rounded bg-border" />

              <div className="h-5 w-28 rounded bg-border" />

              <div className="h-3 w-40 rounded bg-border" />
            </div>
          </div>
        </div>


        {/* OVERVIEW CARDS */}

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map(
            (_, index) => (
              <div
                key={index}
                className="space-y-4 rounded-xl border border-border bg-surface p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="h-3 w-24 rounded bg-border" />

                  <div className="size-9 shrink-0 rounded-lg bg-border" />
                </div>

                <div className="h-8 w-16 rounded bg-border" />

                <div className="h-3 w-full rounded bg-border" />
              </div>
            )
          )}
        </div>


        {/* COURSE SECTION HEADER */}

        <div className="space-y-2">
          <div className="h-6 w-40 rounded bg-border" />

          <div className="h-3 w-56 rounded bg-border" />
        </div>


        {/* COURSE CARDS */}

        <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
          {Array.from({ length: 2 }).map(
            (_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-xl border border-border bg-surface"
              >
                <div className="flex items-start gap-3 p-5">
                  <div className="size-11 shrink-0 rounded-xl bg-border" />

                  <div className="flex-1 space-y-3">
                    <div className="h-5 w-40 max-w-full rounded bg-border" />

                    <div className="h-3 w-20 rounded bg-border" />

                    <div className="h-6 w-24 rounded-full bg-border" />
                  </div>

                  <div className="h-9 w-14 rounded-lg bg-border" />
                </div>

                <div className="space-y-3 border-t border-border p-5">
                  <div className="h-4 w-36 rounded bg-border" />

                  <div className="h-4 w-28 rounded bg-border" />

                  <div className="h-3 w-40 rounded bg-border" />
                </div>

                <div className="border-t border-border p-4">
                  <div className="h-3 w-44 rounded bg-border" />
                </div>
              </div>
            )
          )}
        </div>

      </div>
    </main>
  );
}