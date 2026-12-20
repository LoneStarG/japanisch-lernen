// Illustrationen (lokal erzeugt mit Z-Image Turbo, siehe grafiken-roh/)
import heute from './assets/bilder/heute.webp'
import woerter from './assets/bilder/woerter.webp'
import kanji from './assets/bilder/kanji.webp'
import tipps from './assets/bilder/tipps.webp'
import reden from './assets/bilder/reden.webp'
import geschafft from './assets/bilder/geschafft.webp'
import leer from './assets/bilder/leer.webp'
import logo from './assets/bilder/logo.webp'
import hallo from './assets/bilder/stufe-hallo.webp'
import name from './assets/bilder/stufe-name.webp'
import alter from './assets/bilder/stufe-alter.webp'
import herkunft from './assets/bilder/stufe-herkunft.webp'
import moegen from './assets/bilder/stufe-moegen.webp'
import tschuess from './assets/bilder/stufe-tschuess.webp'

export const BILD = { heute, woerter, kanji, tipps, reden, geschafft, leer, logo }

/** Bild je Gesprächsstufe (id aus data/talk.ts) */
export const STUFE: Record<string, string> = { hallo, name, alter, herkunft, moegen, tschuess, alles: geschafft }
