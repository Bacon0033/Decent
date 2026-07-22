const testimonials = Array.from({ length: 6 }, (_, index) => ({
  id: index + 1,
  initials: 'PN',
  name: 'Placeholder Name',
  quote: 'Placeholder testimonial text about using Decent Espresso and the experience it brings to a daily coffee workflow.',
}));

export function WhyDecent() {
  return (
    <section className="bg-gradient-to-b from-gray-50 to-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        <div className="mb-10 space-y-4 text-center sm:mb-16">
          <h2 className="text-3xl leading-tight text-primary sm:text-4xl lg:text-5xl">
            Why baristas choose Decent over traditional machines
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
          {testimonials.map((testimonial) => (
            <article
              key={testimonial.id}
              className="flex min-h-[250px] w-full max-w-sm flex-col space-y-4 rounded-lg border border-gray-300 bg-white p-5 shadow-md transition-shadow duration-200 md:hover:shadow-xl sm:min-h-[280px] sm:space-y-5 sm:p-6"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-semibold text-white" style={{ backgroundColor: '#242321' }}>
                  {testimonial.initials}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-medium text-gray-900">{testimonial.name}</h3>
                </div>
              </div>

              <div className="text-xl leading-none" style={{ color: '#d5a72f' }} role="img" aria-label="5 out of 5 stars">
                <span aria-hidden="true">★★★★★</span>
              </div>

              <p className="flex-1 leading-6 text-gray-700">{testimonial.quote}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
