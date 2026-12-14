import { describe, expect, it } from 'vitest'
import { customName, hasEntry, isCustomId, normalizeName, resolveEntry, toCustomId } from '../lib/customEntry'
import { nameById } from '../lib/lookup'
import { majors } from '../data/masterData'

const options = [
  { id: 'arcgis', label: 'ArcGIS' },
  { id: 'qgis', label: 'QGIS' },
]

describe('직접 입력 항목 (custom:이름)', () => {
  it('공백을 정리해 custom: id로 만든다', () => {
    expect(toCustomId('  Global   Mapper ')).toBe('custom:Global Mapper')
    expect(isCustomId('custom:Global Mapper')).toBe(true)
    expect(isCustomId('arcgis')).toBe(false)
    expect(customName('custom:Global Mapper')).toBe('Global Mapper')
  })

  it('목록에 같은 이름이 있으면 그 항목 id를 쓴다 (대소문자·공백 무시)', () => {
    expect(resolveEntry(options, 'arc gis')).toBe('arcgis')
    expect(resolveEntry(options, 'Pix4D')).toBe('custom:Pix4D')
    expect(resolveEntry(options, '   ')).toBeNull()
  })

  it('이미 들어 있는지 이름 기준으로 확인', () => {
    const labelOf = (id: string) => options.find((o) => o.id === id)?.label ?? customName(id)
    expect(hasEntry(['custom:Pix4D'], 'custom:pix4d', labelOf)).toBe(true)
    expect(hasEntry(['arcgis'], 'custom:ArcGIS', labelOf)).toBe(true)
    expect(hasEntry(['arcgis'], 'custom:Pix4D', labelOf)).toBe(false)
  })

  it('nameById는 직접 입력 항목 이름을 그대로 보여 준다', () => {
    expect(nameById(majors, 'custom:산림자원학과')).toBe('산림자원학과')
    expect(nameById(majors, 'forest-management')).toBe('산림경영학')
    expect(nameById(majors, 'nope')).toBe('')
  })

  it('이름 비교용 정규화', () => {
    expect(normalizeName('산림 GIS‧공간정보')).toBe(normalizeName('산림GIS·공간 정보'))
  })
})
