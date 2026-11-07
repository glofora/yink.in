import React, { useState } from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Globe, MapPin, TrendingUp, Users } from 'lucide-react';

export interface CountryClickData {
    code: string;
    name: string;
    count: number;
    percentage: number;
}

interface WorldMapProps {
    countries: CountryClickData[];
    totalClicks: number;
}

// Projection coordinates (SVG 1000x500 Robinson-style equirectangular projection)
// Translates longitude (-180..180) to x (0..1000) and latitude (90..-90) to y (0..500)
const geoToSvg = (lat: number, lon: number): [number, number] => {
    const x = ((lon + 180) / 360) * 1000;
    const y = ((90 - lat) / 180) * 500;
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
};

// Coordinate reference dictionary for ISO Alpha-2 countries (approximate visual centers)
const COUNTRY_COORDINATES: Record<string, [number, number]> = {
    US: geoToSvg(37.09, -95.71),
    CA: geoToSvg(56.13, -106.34),
    MX: geoToSvg(23.63, -102.55),
    BR: geoToSvg(-14.23, -51.92),
    AR: geoToSvg(-38.41, -63.61),
    CL: geoToSvg(-35.67, -71.54),
    CO: geoToSvg(4.57, -74.29),
    PE: geoToSvg(-9.19, -75.01),
    VE: geoToSvg(6.42, -66.58),
    GB: geoToSvg(55.37, -3.43),
    DE: geoToSvg(51.16, 10.45),
    FR: geoToSvg(46.22, 2.21),
    IT: geoToSvg(41.87, 12.56),
    ES: geoToSvg(40.46, -3.74),
    PT: geoToSvg(39.39, -8.22),
    NL: geoToSvg(52.13, 5.29),
    BE: geoToSvg(50.5, 4.46),
    CH: geoToSvg(46.81, 8.22),
    AT: geoToSvg(47.51, 14.55),
    SE: geoToSvg(60.12, 18.64),
    NO: geoToSvg(60.47, 8.46),
    FI: geoToSvg(61.92, 25.74),
    DK: geoToSvg(56.26, 9.5),
    IE: geoToSvg(53.41, -8.24),
    PL: geoToSvg(51.91, 19.14),
    UA: geoToSvg(48.37, 31.16),
    RO: geoToSvg(45.94, 24.96),
    CZ: geoToSvg(49.81, 15.47),
    GR: geoToSvg(39.07, 21.82),
    TR: geoToSvg(38.96, 35.24),
    RU: geoToSvg(61.52, 105.31),
    IN: geoToSvg(20.59, 78.96),
    PK: geoToSvg(30.37, 69.34),
    BD: geoToSvg(23.68, 90.35),
    LK: geoToSvg(7.87, 80.77),
    NP: geoToSvg(28.39, 84.12),
    CN: geoToSvg(35.86, 104.19),
    JP: geoToSvg(36.2, 138.25),
    KR: geoToSvg(35.9, 127.76),
    TW: geoToSvg(23.69, 120.96),
    HK: geoToSvg(22.31, 114.16),
    SG: geoToSvg(1.35, 103.81),
    MY: geoToSvg(4.21, 101.97),
    ID: geoToSvg(-0.78, 113.92),
    TH: geoToSvg(15.87, 100.99),
    VN: geoToSvg(14.05, 108.27),
    PH: geoToSvg(12.87, 121.77),
    AU: geoToSvg(-25.27, 133.77),
    NZ: geoToSvg(-40.9, 174.88),
    AE: geoToSvg(23.42, 53.84),
    SA: geoToSvg(23.88, 45.07),
    QA: geoToSvg(25.35, 51.18),
    KW: geoToSvg(29.31, 47.48),
    OM: geoToSvg(21.51, 55.92),
    IL: geoToSvg(31.04, 34.85),
    EG: geoToSvg(26.82, 30.8),
    ZA: geoToSvg(-30.55, 22.93),
    NG: geoToSvg(9.08, 8.67),
    KE: geoToSvg(-0.02, 37.9),
    GH: geoToSvg(7.94, -1.02),
    MA: geoToSvg(31.79, -7.09),
};

const getCountryFlag = (code: string): string => {
    if (!code || code === 'XX' || code.length !== 2) return '🌐';
    const upper = code.toUpperCase();
    return String.fromCodePoint(
        ...[...upper].map((c) => 127397 + c.charCodeAt(0)),
    );
};

export function WorldMap({ countries = [], totalClicks = 0 }: WorldMapProps) {
    const [hoveredCountry, setHoveredCountry] =
        useState<CountryClickData | null>(null);
    const [selectedCountry, setSelectedCountry] =
        useState<CountryClickData | null>(null);

    // Map countries by upper-case code
    const countryMap = new Map<string, CountryClickData>();
    countries.forEach((c) => {
        countryMap.set(c.code.toUpperCase(), c);
    });

    const maxCount = Math.max(...countries.map((c) => c.count), 1);

    return (
        <Card className="border border-border/80 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                    <CardTitle className="flex items-center gap-2 text-base font-semibold">
                        <Globe className="h-4 w-4 text-indigo-500" />
                        Global Audience & Country Click Map
                    </CardTitle>
                    <CardDescription className="text-xs">
                        Interactive geographic heat map of link visitors and
                        open volume worldwide
                    </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                    <Badge
                        variant="outline"
                        className="gap-1.5 font-mono text-xs"
                    >
                        <Users className="h-3 w-3 text-indigo-500" />
                        {countries.length}{' '}
                        {countries.length === 1 ? 'Country' : 'Countries'}
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-2">
                {/* SVG Map Container */}
                <div className="relative w-full overflow-hidden rounded-xl border border-border/60 bg-slate-950/90 p-2 shadow-inner sm:p-4">
                    {/* SVG Map */}
                    <svg
                        viewBox="0 0 1000 500"
                        className="h-auto w-full select-none"
                        style={{ minHeight: '260px', maxHeight: '440px' }}
                    >
                        <defs>
                            {/* Grid pattern */}
                            <pattern
                                id="worldGrid"
                                width="40"
                                height="40"
                                patternUnits="userSpaceOnUse"
                            >
                                <path
                                    d="M 40 0 L 0 0 0 40"
                                    fill="none"
                                    stroke="rgba(255, 255, 255, 0.04)"
                                    strokeWidth="0.8"
                                />
                            </pattern>

                            {/* Glow filter */}
                            <filter
                                id="countryGlow"
                                x="-50%"
                                y="-50%"
                                width="200%"
                                height="200%"
                            >
                                <feGaussianBlur
                                    stdDeviation="3"
                                    result="blur"
                                />
                                <feMerge>
                                    <feMergeNode in="blur" />
                                    <feMergeNode in="SourceGraphic" />
                                </feMerge>
                            </filter>
                        </defs>

                        {/* Background Grid */}
                        <rect
                            width="1000"
                            height="500"
                            fill="url(#worldGrid)"
                        />

                        {/* Latitude / Equator line */}
                        <line
                            x1="0"
                            y1="250"
                            x2="1000"
                            y2="250"
                            stroke="rgba(99, 102, 241, 0.15)"
                            strokeWidth="1"
                            strokeDasharray="4 4"
                        />

                        {/* Simplified Continental Landmasses (Robinson/Equirectangular paths) */}
                        <g
                            fill="#1e293b"
                            stroke="#334155"
                            strokeWidth="0.75"
                            className="opacity-90"
                        >
                            {/* North America */}
                            <path d="M 120,60 L 260,50 L 320,80 L 270,120 L 290,160 L 240,190 L 230,240 L 190,260 L 170,230 L 150,210 L 110,180 L 80,120 Z" />
                            {/* Greenland */}
                            <path d="M 330,40 L 400,30 L 420,70 L 370,95 L 340,75 Z" />
                            {/* South America */}
                            <path d="M 230,270 L 310,280 L 360,320 L 340,410 L 280,470 L 250,420 L 240,330 Z" />
                            {/* Europe */}
                            <path d="M 460,90 L 530,85 L 560,110 L 530,170 L 470,175 L 450,140 Z" />
                            {/* Africa */}
                            <path d="M 460,190 L 550,190 L 580,260 L 540,370 L 480,380 L 440,280 L 440,220 Z" />
                            {/* Madagascar */}
                            <path d="M 590,340 L 605,340 L 600,380 L 585,370 Z" />
                            {/* Asia */}
                            <path d="M 560,90 L 740,70 L 850,90 L 880,140 L 840,190 L 760,200 L 730,270 L 670,270 L 640,210 L 570,190 L 560,130 Z" />
                            {/* Indian Subcontinent */}
                            <path d="M 670,210 L 730,220 L 710,290 L 670,260 Z" />
                            {/* Southeast Asia / Indochina */}
                            <path d="M 740,210 L 800,220 L 780,280 L 740,260 Z" />
                            {/* Japan */}
                            <path d="M 870,160 L 885,150 L 895,185 L 875,195 Z" />
                            {/* Australia */}
                            <path d="M 780,330 L 890,320 L 910,380 L 860,430 L 780,410 L 760,360 Z" />
                            {/* New Zealand */}
                            <path d="M 930,410 L 950,410 L 940,450 L 925,440 Z" />
                            {/* Indonesia / Philippines islands */}
                            <path d="M 760,290 L 840,300 L 850,315 L 770,305 Z" />
                        </g>

                        {/* Interactive Country Click Markers */}
                        {countries.map((country) => {
                            const coords =
                                COUNTRY_COORDINATES[country.code.toUpperCase()];
                            if (!coords) return null;

                            const [cx, cy] = coords;
                            const isHovered =
                                hoveredCountry?.code === country.code;
                            const isSelected =
                                selectedCountry?.code === country.code;

                            // Scale radius dynamically: 5px up to 18px based on click proportion
                            const ratio = country.count / maxCount;
                            const radius = Math.max(
                                5,
                                Math.min(18, Math.round(5 + ratio * 13)),
                            );

                            return (
                                <g
                                    key={country.code}
                                    className="cursor-pointer transition-transform duration-200"
                                    onMouseEnter={() =>
                                        setHoveredCountry(country)
                                    }
                                    onMouseLeave={() => setHoveredCountry(null)}
                                    onClick={() =>
                                        setSelectedCountry(
                                            selectedCountry?.code ===
                                                country.code
                                                ? null
                                                : country,
                                        )
                                    }
                                >
                                    {/* Pulse ring for active traffic */}
                                    <circle
                                        cx={cx}
                                        cy={cy}
                                        r={radius + 4}
                                        fill="none"
                                        stroke="#818cf8"
                                        strokeWidth="1.5"
                                        className="animate-ping opacity-50"
                                        style={{ animationDuration: '2.5s' }}
                                    />

                                    {/* Outer glow ring */}
                                    <circle
                                        cx={cx}
                                        cy={cy}
                                        r={
                                            radius +
                                            (isHovered || isSelected ? 4 : 2)
                                        }
                                        fill="#4f46e5"
                                        fillOpacity={
                                            isHovered || isSelected ? 0.35 : 0.2
                                        }
                                        filter="url(#countryGlow)"
                                    />

                                    {/* Main country dot */}
                                    <circle
                                        cx={cx}
                                        cy={cy}
                                        r={radius}
                                        fill={
                                            isHovered || isSelected
                                                ? '#a5b4fc'
                                                : '#6366f1'
                                        }
                                        stroke="#ffffff"
                                        strokeWidth={
                                            isHovered || isSelected ? 2 : 1.2
                                        }
                                    />

                                    {/* Small count label for top countries */}
                                    {radius >= 8 && (
                                        <text
                                            x={cx}
                                            y={cy + 3}
                                            textAnchor="middle"
                                            fontSize="9"
                                            fontWeight="700"
                                            fill="#ffffff"
                                            className="pointer-events-none font-mono select-none"
                                        >
                                            {country.count > 999
                                                ? `${Math.round(country.count / 100) / 10}k`
                                                : country.count}
                                        </text>
                                    )}
                                </g>
                            );
                        })}
                    </svg>

                    {/* Floating Hover Card / Tooltip */}
                    {hoveredCountry && (
                        <div className="pointer-events-none absolute bottom-4 left-4 z-20 flex animate-in items-center gap-3 rounded-lg border border-indigo-500/30 bg-slate-900/95 p-2.5 shadow-xl backdrop-blur-md transition-all duration-150 zoom-in-95 fade-in">
                            <span className="text-2xl">
                                {getCountryFlag(hoveredCountry.code)}
                            </span>
                            <div>
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                                    <span>{hoveredCountry.name}</span>
                                    <span className="font-mono text-[10px] text-indigo-300">
                                        ({hoveredCountry.code})
                                    </span>
                                </div>
                                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-300">
                                    <span className="font-mono font-bold text-indigo-400">
                                        {hoveredCountry.count.toLocaleString()}{' '}
                                        {hoveredCountry.count === 1
                                            ? 'open'
                                            : 'opens'}
                                    </span>
                                    <span>•</span>
                                    <span className="font-mono text-slate-400">
                                        {hoveredCountry.percentage}% of traffic
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Map Legend */}
                    <div className="absolute right-3 bottom-3 hidden rounded-md border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-[10px] text-slate-400 shadow-sm sm:flex sm:items-center sm:gap-2">
                        <span className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-indigo-500" />{' '}
                            Clicks Volume
                        </span>
                        <span>•</span>
                        <span>Tap country dot to inspect</span>
                    </div>
                </div>

                {/* Country Cards & Open Volume Ranking */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        <span className="flex items-center gap-1.5">
                            <TrendingUp className="h-3.5 w-3.5 text-indigo-500" />
                            Country Open Volume Breakdown
                        </span>
                        <span>{totalClicks.toLocaleString()} Total Opens</span>
                    </div>

                    {countries.length === 0 ? (
                        <div className="py-6 text-center text-xs text-muted-foreground">
                            No country click data recorded yet. Share your short
                            link to see live geographic traffic on this world
                            map!
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                            {countries.map((c, idx) => {
                                const isSelected =
                                    selectedCountry?.code === c.code;
                                return (
                                    <div
                                        key={c.code}
                                        onClick={() =>
                                            setSelectedCountry(
                                                selectedCountry?.code === c.code
                                                    ? null
                                                    : c,
                                            )
                                        }
                                        className={`cursor-pointer rounded-lg border p-2.5 transition-all duration-150 ${
                                            isSelected
                                                ? 'border-indigo-500 bg-indigo-500/10 shadow-sm'
                                                : 'border-border/70 bg-muted/30 hover:border-border hover:bg-muted/60'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2 truncate">
                                                <span className="text-lg">
                                                    {getCountryFlag(c.code)}
                                                </span>
                                                <div className="truncate">
                                                    <div className="truncate text-xs font-semibold text-foreground">
                                                        {c.name}
                                                    </div>
                                                    <div className="font-mono text-[10px] text-muted-foreground">
                                                        #{idx + 1} • {c.code}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <div className="font-mono text-xs font-bold text-foreground">
                                                    {c.count.toLocaleString()}
                                                </div>
                                                <div className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400">
                                                    {c.percentage}%
                                                </div>
                                            </div>
                                        </div>

                                        {/* Country Progress Bar */}
                                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                            <div
                                                className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                                                style={{
                                                    width: `${Math.max(4, c.percentage)}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
