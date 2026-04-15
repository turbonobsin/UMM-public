// adjustColorForTheme, hexToRgb, rgbToHex, rgbToHsl, hslToRgb, contrastRatio functions are from Bing Chat

// const white = { r: 255, g: 255, b: 255 };
// const black = { r: 0, g: 0, b: 0 };

export function isColorBlack(color:string){
	let c = color.startsWith("#") ? color : getHex(color);
	return c == "#000" || c == "#000000";
}

export function adjustColorForTheme(
		hex:string,
		isDarkTheme:boolean
){
	if(!hex.startsWith("#")) hex = getHex(hex);

	if(hex == "#000" || hex == "#000000"){
		return "var(--color-text)";
	}
	const rgb = hexToRgb(hex);
	if (!rgb || !isDarkTheme) return hex;

	let { r, g, b } = rgb;
	// r = 255 - r; // invert
	// g = 255 - g;
	// b = 255 - b;

	// Convert to HSL
	let { h, s, l } = rgbToHsl(r, g, b);
	h *= 360;
	s *= 100;
	l *= 100;

	l = 100 - l;
	if(isDarkTheme){
		// l += 12;
		let amt = (100 - l)*0.3;
		l += amt;
	}
	
	// h += 180; // rotate back to normal color
	// h %= 360;

	let adjusted = hslToRgb(h/360,s/100,l/100);
	return rgbToHex(adjusted.r,adjusted.g,adjusted.b);
}

export function adjustColorForTheme2(
	hex: string,
	isDarkTheme: boolean,
	minContrast: number = 4.5
): string {
	if(!hex.startsWith("#")) hex = getHex(hex);
	const rgb = hexToRgb(hex);
	if (!rgb) return hex;

	const { r, g, b } = rgb;

	// Detect grayscale (no hue)
	const isGray = r === g && g === b;

	// Convert to HSL
	let { h, s, l } = rgbToHsl(r, g, b);

	if (isDarkTheme) {
		if (isGray) {
			// For grayscale: only adjust brightness
			l = Math.min(0.9, l + 0.35);
		} else {
			// For colored text: preserve hue, adjust brightness
			l = Math.min(0.85, l + 0.25);

			// Slight saturation boost but not too much
			s = Math.min(1, s * 1.15);
		}
	} else {
		// Light theme adjustments (very subtle)
		if (isGray) {
			l = Math.max(0.1, l - 0.05);
		} else {
			l = Math.max(0.15, l - 0.05);
			s = Math.min(1, s * 1.05);
		}
	}

	// Convert back to RGB
	let adjusted = hslToRgb(h, s, l);

	// Ensure contrast against background
	const bg = isDarkTheme
		? { r: 255, g: 255, b: 255 }
		: { r: 0, g: 0, b: 0 };

	if (contrastRatio(adjusted, bg) < minContrast) {
		if (isDarkTheme) {
			// brighten more
			l = Math.min(0.95, l + 0.15);
		} else {
			// darken more
			l = Math.max(0.05, l - 0.15);
		}
		adjusted = hslToRgb(h, s, l);
	}

	return rgbToHex(adjusted.r, adjusted.g, adjusted.b);
}

(window as any).adjustColorForTheme = adjustColorForTheme;

export function hexToRgb(hex: string) {
		let clean = hex.replace("#", "");
		if(clean.length == 3){
				let r = clean[0];
				let g = clean[1];
				let b = clean[2];
				clean = r+r+g+g+b+b;
		}
		if (clean.length !== 6) return null;
		const r = parseInt(clean.slice(0, 2), 16);
		const g = parseInt(clean.slice(2, 4), 16);
		const b = parseInt(clean.slice(4, 6), 16);
		return { r, g, b };
}

export function rgbToHex(r: number, g: number, b: number) {
		return (
				"#" +
				[r, g, b]
						.map(x => x.toString(16).padStart(2, "0"))
						.join("")
		);
}

export function rgbToHsl(r: number, g: number, b: number) {
		r /= 255; g /= 255; b /= 255;
		const max = Math.max(r, g, b), min = Math.min(r, g, b);
		let h = 0, s = 0, l = (max + min) / 2;

		if (max !== min) {
				const d = max - min;
				s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
				switch (max) {
						case r: h = (g - b) / d + (g < b ? 6 : 0); break;
						case g: h = (b - r) / d + 2; break;
						case b: h = (r - g) / d + 4; break;
				}
				h /= 6;
		}

		return { h, s, l };
}

export function hslToRgb(h: number, s: number, l: number) {
		let r, g, b;

		if (s === 0) {
				r = g = b = l; // gray
		} else {
				const hue2rgb = (p: number, q: number, t: number) => {
						if (t < 0) t += 1;
						if (t > 1) t -= 1;
						if (t < 1 / 6) return p + (q - p) * 6 * t;
						if (t < 1 / 2) return q;
						if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
						return p;
				};

				const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
				const p = 2 * l - q;

				r = hue2rgb(p, q, h + 1 / 3);
				g = hue2rgb(p, q, h);
				b = hue2rgb(p, q, h - 1 / 3);
		}

		return {
				r: Math.round(r * 255),
				g: Math.round(g * 255),
				b: Math.round(b * 255)
		};
}

export function contrastRatio(fg: { r: number, g: number, b: number }, bg: { r: number, g: number, b: number }) {
		const lum = (c: { r: number, g: number, b: number }) => {
				const a = [c.r, c.g, c.b].map(v => {
						v /= 255;
						return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
				});
				return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
		};

		const L1 = lum(fg);
		const L2 = lum(bg);
		return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
}

// by me

const colorConvertCan = document.createElement("canvas");
colorConvertCan.width = 1;
colorConvertCan.height = 1;
const colorConvertCtx = colorConvertCan.getContext("2d",{willReadFrequently:true});

export function getHex(cssColor:string){
	if(!colorConvertCtx) return cssColor; // nothing to do...
	if(cssColor.startsWith("#")) return cssColor;

	if(cssColor.startsWith("var")){
		let span = document.createElement("span");
		span.style.color = cssColor;
		document.body.appendChild(span);
		cssColor = getComputedStyle(span).color;
		span.remove();
	}

    colorConvertCtx.fillStyle = cssColor;
    colorConvertCtx.fillRect(0,0,1,1);

    let [r,g,b] = colorConvertCtx.getImageData(0,0,1,1).data;
    let hr = r.toString(16).padStart(2,"0");
    let hg = g.toString(16).padStart(2,"0");
    let hb = b.toString(16).padStart(2,"0");
    return `#${hr}${hg}${hb}`;
}

export function getInvColor(bgColor:string){
	bgColor = getHex(bgColor);
	if(!bgColor.startsWith("#")) return "#fff";

	let short = bgColor.length == 4;
	let r = parseInt(short ? bgColor[1] : bgColor.substring(1,3),16);
	let g = parseInt(short ? bgColor[2] : bgColor.substring(3,5),16);
	let b = parseInt(short ? bgColor[3] : bgColor.substring(5,7),16);

	r = 255 - r;
	g = 255 - g;
	b = 255 - b;

	return rgbToHex(r,g,b);
}

export function getAutoColor(bgColor:string){
	bgColor = getHex(bgColor); // #32cc33
	// textColor = getHex(textColor);
	// textColor = getHex("var(--color-text)");
	// let textColor = getHex("var(--color-bg)");
	// console.log("Text",textColor);

	let textLight = "#f0f0f0";
	let textDark = "#090909";

	let rgb = hexToRgb(bgColor) ?? {r:0,g:0,b:0};

	let {h,s,l} = rgbToHsl(rgb.r,rgb.g,rgb.b);
	// console.log(h,s,l);

	if(l > 0.5){ // want a darker shade
		return textDark;
	}
	else{ // want a lighter shade
		return textLight;
	}
}

// quick test
let color = "#ff0000";
console.log(color,adjustColorForTheme(color,true));