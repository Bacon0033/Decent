import { BookOpen, CirclePlay, Instagram, Mail, MessageCircle, Rocket, Search, Wrench, X } from 'lucide-react';
import { useState } from 'react';

export function Support() {
  const [showContactOptions, setShowContactOptions] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAIResponse, setShowAIResponse] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowAIResponse(true);
    }
  };

  const contactOptions = [
    {
      name: 'WhatsApp',
      icon: MessageCircle,
      description: 'Chat with us on WhatsApp',
      action: () => window.open('https://wa.me/1234567890', '_blank')
    },
    {
      name: 'Instagram',
      icon: Instagram,
      description: 'Message us on Instagram',
      action: () => window.open('https://instagram.com/decentespresso', '_blank')
    },
    {
      name: 'Email',
      icon: Mail,
      description: 'Send us an email',
      action: () => window.location.href = 'mailto:support@decentespresso.com'
    }
  ];

  const quickActions = [
    { label: 'Getting Started', icon: Rocket },
    { label: 'Troubleshooting', icon: Wrench },
    { label: 'User Manual', icon: BookOpen },
    { label: 'Video Tutorials', icon: CirclePlay }
  ];

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6 relative">
      {/* Main content */}
      <div className="w-full max-w-2xl mx-auto text-center space-y-8">
        <h1 className="text-5xl lg:text-6xl text-primary mb-8">
          How can we help?
        </h1>

        {/* Search bar */}
        <form onSubmit={handleSearch} className="relative">
          <div className="relative flex items-center">
            <Search className="absolute left-6 w-5 h-5 text-primary/40" />
            <input
              type="text"
              placeholder="Search for help..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-14 pr-6 py-5 bg-white border-2 border-primary/10 rounded-full text-primary placeholder:text-primary/40 focus:outline-none focus:border-accent/50 transition-all hover:shadow-lg"
            />
          </div>
        </form>

        {/* AI Response */}
        {showAIResponse && (
          <div
            role="status"
            aria-live="polite"
            className="mt-8 animate-in overflow-hidden rounded-lg border border-primary/15 bg-white text-left shadow-[0_12px_34px_rgba(24,23,21,0.08)] fade-in slide-in-from-bottom-2 duration-300"
          >
            <div className="flex items-start gap-4 p-5 sm:gap-5 sm:p-6">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-white shadow-sm">
                <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-primary/55">
                    Support assistant
                  </p>
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                </div>
                <p className="mt-2 text-base leading-7 text-primary">
                  We can help with <span className="font-medium">“{searchQuery.trim()}”</span>.
                </p>
                <p className="mt-1 text-sm leading-6 text-primary/65">
                  Start with the relevant guides below, or chat with the support team for help with your specific setup.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Quick action buttons */}
        <div className="flex flex-wrap gap-4 justify-center pt-4">
          <button
            onClick={() => setShowContactOptions(true)}
            className="px-6 py-3 bg-accent text-white rounded-lg hover:bg-accent/90 transition-all hover:shadow-lg transform hover:-translate-y-0.5 flex items-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            Chat with a real person
          </button>
          
          {quickActions.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className="px-6 py-3 bg-white border-2 border-primary/10 text-primary rounded-lg hover:border-accent/30 hover:bg-accent/5 transition-all hover:shadow-lg transform hover:-translate-y-0.5 flex items-center gap-2"
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Popular topics */}
        <div className="pt-12 space-y-4">
          <p className="text-primary/60">Popular topics:</p>
          <div className="flex flex-wrap gap-3 justify-center">
            {['Machine setup', 'Cleaning & maintenance', 'Software updates', 'Warranty info', 'Shipping & delivery'].map((topic) => (
              <button
                key={topic}
                className="px-4 py-2 text-primary/70 hover:text-accent underline-offset-4 hover:underline transition-colors"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Contact Options Modal */}
      {showContactOptions && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl max-w-lg w-full p-8 relative shadow-2xl">
            <button
              onClick={() => setShowContactOptions(false)}
              className="absolute top-4 right-4 text-primary/40 hover:text-primary transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <h2 className="text-3xl text-primary mb-2">
              Chat with a real person
            </h2>
            <p className="text-primary/60 mb-8">
              Choose your preferred way to reach us
            </p>

            <div className="space-y-4">
              {contactOptions.map(({ name, icon: Icon, description, action }) => (
                <button
                  key={name}
                  onClick={action}
                  className="w-full p-5 bg-white border-2 border-primary/10 rounded-xl hover:border-accent/50 hover:bg-accent/5 transition-all hover:shadow-lg transform hover:-translate-y-0.5 text-left flex items-center gap-4"
                >
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent/[0.07] text-accent">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-primary">{name}</div>
                    <div className="text-primary/60">{description}</div>
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-primary/10 text-center">
              <p className="text-primary/60">
                Average response time: <span className="text-accent">Under 2 hours</span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
