/**
 * Impact Local: click measuring on every page.
 *
 * Phone, e-mail, directions and review links (also plain tel:/mailto: links in the theme) send an event to
 * whatever is on the page: dataLayer (GTM), gtag (GA4), fbq (Meta) and ttq (TikTok), and add one to the
 * plugin's own counter (window.impactLocalCount from reach.js, after analytics consent).
 * No tracking code of its own.
 */
( function () {
	document.addEventListener( 'click', function ( e ) {
		var a = e.target.closest && e.target.closest( 'a' );
		if ( ! a ) {
			return;
		}
		var h = a.getAttribute( 'href' ) || '',
			t = a.getAttribute( 'data-il-track' ) || ( h.indexOf( 'tel:' ) === 0 ? 'call' : ( h.indexOf( 'mailto:' ) === 0 ? 'email' : ( /google\.[a-z.]+\/maps\/dir|maps\.app\.goo\.gl/.test( h ) ? 'directions' : ( /g\.page\/r\/|writereview/.test( h ) ? 'review' : '' ) ) ) );
		if ( ! t ) {
			return;
		}
		var n = { call: 'click_to_call', email: 'click_to_email', directions: 'click_directions', review: 'click_review' }[ t ];
		window.dataLayer = window.dataLayer || [];
		window.dataLayer.push( { event: n, impact_local_link: h.replace( /^mailto:/, '' ) } );
		if ( typeof window.gtag === 'function' ) {
			window.gtag( 'event', n, { link_url: h } );
		}
		if ( typeof window.impactLocalCount === 'function' ) {
			window.impactLocalCount( t );
		}
		if ( t === 'call' || t === 'email' ) {
			if ( typeof window.fbq === 'function' ) {
				window.fbq( 'track', 'Contact' );
			}
			if ( window.ttq && window.ttq.track ) {
				window.ttq.track( 'Contact' );
			}
		}
	}, true );
} )();
