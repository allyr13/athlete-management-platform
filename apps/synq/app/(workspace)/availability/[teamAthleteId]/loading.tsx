export default function AthleteAvailabilityLoading() {

  return (

    <div
      aria-busy="true"
      aria-label="Loading athlete availability"
      className="animate-pulse space-y-6"
    >

      {/* BACK NAVIGATION */}

      <div className="
        h-4 w-40 rounded bg-border
      " />


      {/* PAGE HEADER */}

      <div className="
        flex flex-wrap items-center
        justify-between gap-4
      ">

        <div className="space-y-3">

          <div className="
            h-8 w-64 max-w-full
            rounded bg-border
          " />

          <div className="
            h-4 w-80 max-w-full
            rounded bg-border
          " />

        </div>

        <div className="
          h-10 w-40 rounded-lg bg-border
        " />

      </div>


      {/* ATHLETE PROFILE */}

      <div className="
        rounded-xl border border-border
        bg-surface p-5
      ">

        <div className="
          flex items-center gap-4
        ">

          <div className="
            h-16 w-16 shrink-0
            rounded-2xl bg-border
          " />

          <div className="
            min-w-0 flex-1 space-y-3
          ">

            <div className="
              h-6 w-48 max-w-full
              rounded bg-border
            " />

            <div className="
              h-4 w-36 rounded bg-border
            " />

          </div>

        </div>

      </div>


      {/* ACADEMIC TERM */}

      <div className="
        h-24 rounded-xl border
        border-border bg-surface
      " />


      {/* OVERVIEW STATISTICS */}

      <div className="
        grid grid-cols-2 gap-3
        xl:grid-cols-4
      ">

        {Array.from(
          { length: 4 },
          (_, index) => (

            <div
              key={index}
              className="
                space-y-3 rounded-xl
                border border-border
                bg-surface p-4
              "
            >

              <div className="
                h-4 w-24 max-w-full
                rounded bg-border
              " />

              <div className="
                h-8 w-12 rounded bg-border
              " />

              <div className="
                h-3 w-full rounded bg-border
              " />

            </div>

          )
        )}

      </div>


      {/* OVERVIEW BREAKDOWNS */}

      <div className="
        grid gap-4 lg:grid-cols-2
      ">

        {Array.from(
          { length: 2 },
          (_, index) => (

            <div
              key={index}
              className="
                space-y-4 rounded-xl
                border border-border
                bg-surface p-5
              "
            >

              <div className="
                h-5 w-40 rounded bg-border
              " />

              <div className="
                h-4 w-full rounded bg-border
              " />

              <div className="
                h-4 w-full rounded bg-border
              " />

              <div className="
                h-4 w-3/4 rounded bg-border
              " />

            </div>

          )
        )}

      </div>


      {/* RULES HEADER */}

      <div className="
        h-6 w-44 rounded bg-border
      " />


      {/* AVAILABILITY CARDS */}

      <div className="
        grid gap-4 xl:grid-cols-2
      ">

        {Array.from(
          { length: 2 },
          (_, index) => (

            <div
              key={index}
              className="
                space-y-4 rounded-xl
                border border-border
                bg-surface p-5
              "
            >

              <div className="
                flex items-center gap-3
              ">

                <div className="
                  h-11 w-11 rounded-xl bg-border
                " />

                <div className="
                  flex-1 space-y-2
                ">

                  <div className="
                    h-5 w-40 max-w-full
                    rounded bg-border
                  " />

                  <div className="
                    h-3 w-24 rounded bg-border
                  " />

                </div>

              </div>

              <div className="
                h-32 rounded-lg bg-background
              " />

              <div className="flex gap-2">

                <div className="
                  h-9 w-16 rounded-lg bg-border
                " />

                <div className="
                  h-9 w-24 rounded-lg bg-border
                " />

                <div className="
                  h-9 w-20 rounded-lg bg-border
                " />

              </div>

            </div>

          )
        )}

      </div>

    </div>

  );

}