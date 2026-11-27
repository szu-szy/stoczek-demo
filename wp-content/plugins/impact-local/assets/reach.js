/**
 * Impact Local: visit counter on the site (Traffic and reviews).
 *
 * Recognises where the visit came from (AI assistants by referrer or utm_source, the Google Business Profile
 * by its UTM link), pushes ai_referral / gbp_visit to dataLayer and gtag, and counts it in WordPress after
 * analytics consent (CookieYes, Complianz, window.impactLocalConsent) or right away when the owner says the
 * site has no cookie banner. Also exposes window.impactLocalCount() for the click script (track.js).
 * Nothing is stored in the visitor's browser.
 *
 * Config (printed before this file): window.impactLocalReach = { u: REST URL of the counter, free: no banner }.
 */
( function ( c ) {
	if ( ! c ) {
		return;
	}
	var q = {};
	location.search.replace( /^\?/, '' ).split( '&' ).forEach( function ( p ) {
		var i = p.indexOf( '=' ),
			k = i < 0 ? p : p.slice( 0, i );
		if ( k ) {
			try {
				q[ decodeURIComponent( k ).toLowerCase() ] = decodeURIComponent( ( i < 0 ? '' : p.slice( i + 1 ) ).replace( /\+/g, ' ' ) ).toLowerCase();
			} catch ( e ) {}
		}
	} );
	var ref = '';
	try {
		ref = document.referrer ? new URL( document.referrer ).hostname.toLowerCase() : '';
	} catch ( e ) {}
	if ( ref === location.hostname ) {
		ref = '';
	}
	var us = ( q.utm_source || '' ).replace( /^https?:\/\//, '' ).replace( /\/.*$/, '' ),
		AI = [
			[ 'chatgpt', /(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com)$|^chatgpt$/ ],
			[ 'perplexity', /(^|\.)perplexity\.ai$|^perplexity$/ ],
			[ 'gemini', /^(gemini|bard)\.google\.com$|^gemini$/ ],
			[ 'copilot', /^copilot\.microsoft\.com$|^(edgeservices|copilot)\.bing\.com$|^copilot$/ ],
			[ 'claude', /(^|\.)claude\.ai$|^claude$/ ],
			[ 'other_ai', /(^|\.)(deepseek\.com|chat\.deepseek\.com|you\.com|meta\.ai|grok\.com|chat\.mistral\.ai|phind\.com)$/ ]
		],
		src = '';
	if ( q.utm_campaign === 'gbp' || us === 'gbp' ) {
		src = 'gbp';
	} else {
		for ( var i = 0; i < AI.length && ! src; i++ ) {
			if ( AI[ i ][ 1 ].test( ref ) || AI[ i ][ 1 ].test( us ) ) {
				src = AI[ i ][ 0 ];
			}
		}
	}

	var ok = c.free,
		queue = [];
	function send( k ) {
		try {
			var b = new URLSearchParams();
			b.append( 'k', k );
			if ( navigator.sendBeacon ) {
				navigator.sendBeacon( c.u, b );
			} else {
				fetch( c.u, { method: 'POST', body: b, keepalive: true } );
			}
		} catch ( e ) {}
	}
	function flush() {
		while ( queue.length ) {
			send( queue.shift() );
		}
	}
	function grant() {
		if ( ! ok ) {
			ok = true;
			flush();
		}
	}
	window.impactLocalCount = function ( k ) {
		queue.push( k );
		if ( ok ) {
			flush();
		}
	};

	// Consent: Impact Local's own hook (any banner), CookieYes, Complianz.
	var prev = window.impactLocalConsent;
	window.impactLocalConsent = function ( x ) {
		if ( typeof prev === 'function' ) {
			prev( x );
		}
		if ( x && x.analytics ) {
			grant();
		}
	};
	function cky( d ) {
		d = d || {};
		var a = d.accepted || [],
			cat = d.categories || {};
		if ( a.indexOf( 'analytics' ) > -1 || cat.analytics === true ) {
			grant();
		}
	}
	document.addEventListener( 'cookieyes_consent_update', function ( e ) {
		cky( e.detail );
	} );
	document.addEventListener( 'cookieyes_banner_load', function ( e ) {
		cky( e.detail );
	} );
	try {
		if ( typeof window.getCkyConsent === 'function' ) {
			cky( window.getCkyConsent() );
		}
	} catch ( e ) {}
	try {
		if ( typeof window.cmplz_has_consent === 'function' && window.cmplz_has_consent( 'statistics' ) ) {
			grant();
		}
	} catch ( e ) {}
	document.addEventListener( 'cmplz_status_change', function ( e ) {
		if ( e.detail && e.detail.category === 'statistics' && e.detail.value === 'allow' ) {
			grant();
		}
	} );

	if ( src ) {
		window.dataLayer = window.dataLayer || [];
		var ev = src === 'gbp' ? 'gbp_visit' : 'ai_referral';
		window.dataLayer.push( { event: ev, impact_local_source: src } );
		if ( typeof window.gtag === 'function' ) {
			window.gtag( 'event', ev, { impact_local_source: src } );
		}
		window.impactLocalCount( src );
	}
} )( window.impactLocalReach );
