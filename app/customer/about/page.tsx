'use client';

export default function AboutPage() {
  return (
    <div style={{ backgroundColor: '#faf6f3', minHeight: '100vh', color: '#495057' }}>
      
      {/* HERO SECTION */}
      <section style={{
        textAlign: 'center',
        padding: '80px 20px',
        backgroundColor: '#fff',
        borderBottom: '1px solid #f1ece8'
      }}>
        <span style={{ 
          fontSize: '14px', 
          textTransform: 'uppercase', 
          letterSpacing: '2px', 
          color: '#cca38e',
          fontWeight: '600'
        }}>
          Welcome to Our Journey
        </span>
        <h1 style={{ 
          fontSize: '3.2rem', 
          color: '#333', 
          marginTop: '10px',
          fontWeight: '300',
          letterSpacing: '-0.5px'
        }}>
          Curating Elegance Everyday
        </h1>
        <p style={{ maxWidth: '600px', margin: '20px auto 0', color: '#777', lineHeight: '1.6' }}>
          We believe in timeless craftsmanship, sustainable choices, and bringing refined beauty straight to your doorstep.
        </p>
      </section>

      {/* STORY SECTION */}
      <section style={{ maxWidth: '1100px', margin: '0 auto', padding: '80px 20px' }}>
        <div style={{ display: 'flex', gap: '50px', alignItems: 'center', flexWrap: 'wrap' }}>
          
          {/* Left Text Grid */}
          <div style={{ flex: '1 1 450px' }}>
            <h2 style={{ fontSize: '2rem', color: '#333', marginBottom: '20px', fontWeight: '400' }}>
              How it all started
            </h2>
            <p style={{ lineHeight: '1.7', marginBottom: '15px', color: '#666' }}>
              Founded with a passion for minimalism and premium quality, we set out to build an online space where every piece tells an authentic story. 
            </p>
            <p style={{ lineHeight: '1.7', color: '#666' }}>
              What began as a small passion project quickly grew into a community-centric brand. Today, we partner exclusively with trusted creators and maintain absolute transparency across our delivery networks.
            </p>
          </div>

          {/* Right Aesthetic Image Layout */}
          <div style={{ flex: '1 1 450px', position: 'relative', display: 'flex', justifyContent: 'center' }}>
            <div style={{
              width: '100%',
              maxWidth: '400px',
              height: '450px',
              backgroundColor: '#cca38e',
              borderRadius: '20px 4px 20px 4px',
              opacity: 0.15,
              position: 'absolute',
              transform: 'translate(-15px, 15px)',
              zIndex: 0
            }} />
            <div style={{
              width: '100%',
              maxWidth: '400px',
              height: '450px',
              backgroundColor: '#eae1da',
              borderRadius: '20px 4px 20px 4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '48px',
              color: '#bc937e',
              zIndex: 1,
              boxShadow: '0 15px 35px rgba(204,163,142,0.15)'
            }}>
              ✨
            </div>
          </div>

        </div>
      </section>

      {/* VALUE PROPOSITIONS */}
      <section style={{ backgroundColor: '#fff', padding: '80px 20px', borderTop: '1px solid #f1ece8' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2rem', color: '#333', marginBottom: '40px', fontWeight: '400' }}>
            Our Core Pillars
          </h2>
          
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', 
            gap: '30px' 
          }}>
            {[
              { icon: '🌿', title: 'Conscious Sourcing', desc: 'Carefully chosen eco-friendly materials engineered to withstand the test of time gracefully.' },
              { icon: '🎯', title: 'Uncompromising Quality', desc: 'Rigorous vetting processes ensure absolute flawless execution for every checkout.' },
              { icon: '🤝', title: 'Community Built', desc: 'Your happiness is our metric. Our local, dedicated support team is here for you 24/7.' }
            ].map((value, idx) => (
              <div key={idx} style={{
                padding: '35px 25px',
                backgroundColor: '#faf6f3',
                borderRadius: '12px',
                transition: 'transform 0.3s ease',
                textAlign: 'left',
                border: '1px solid #f1ece8'
              }}>
                <div style={{ fontSize: '32px', marginBottom: '15px' }}>{value.icon}</div>
                <h3 style={{ fontSize: '18px', color: '#333', marginBottom: '10px' }}>{value.title}</h3>
                <p style={{ fontSize: '14px', color: '#777', lineHeight: '1.6' }}>{value.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}