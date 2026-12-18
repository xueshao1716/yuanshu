import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createGallery } from '../../engine/companion-gallery.mjs'
import { GALLERIES, galleryImage } from '../../frontend/src/components/xiaoyu/widget-state.mjs'

const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
test('two protected sets, editable presets and reversible preset removal', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-gallery-'))
  t.after(() => fs.rmSync(root, {recursive:true, force:true}))
  const g = createGallery(root)
  const save = patch => g.change({revision:g.list().revision, ...patch})
  assert.deepEqual(g.list().groups.map(i=>i.id).sort(), GALLERIES.map(i=>i.id).sort())
  const official = g.list().groups.filter(i=>i.official)
  assert.equal(official.length, 2)
  for (const {id} of official) {
    assert.throws(()=>save({op:'delete', id}))
    assert.throws(()=>save({op:'save', id, label:'改名', images:{}}))
  }
  const id = 'portrait-salt'
  save({op:'save', id, label:'新名', images:{working:image}})
  assert.equal(g.images(id).working, image)
  save({op:'select', id})
  assert.equal(save({op:'delete', id}).skin, 'portrait-tide')
  assert.ok(!g.list().groups.some(i=>i.id===id))
  assert.ok(save({op:'restore',id}).groups.some(i=>i.id===id))
})
test('custom images persist, stay out of polls and use the group cover for missing poses', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-gallery-'))
  t.after(() => fs.rmSync(root, {recursive:true, force:true}))
  const g = createGallery(root)
  const revision = g.list().revision
  const create = images => g.change({op:'save',revision,label:'松风',images})
  for(const invalid of [{}, {neutral:'https://invalid'}, {neutral:image, xxx:image}]) assert.throws(()=>create(invalid))
  const saved = create({neutral:image})
  const id = saved.skin
  assert.match(id, /^custom-/)
  assert.ok(!JSON.stringify(saved).includes('base64'))
  assert.throws(()=>create({neutral:image}), /更新/)
  const reopened = createGallery(root)
  assert.equal(galleryImage(id, reopened.images(id), 'reading'), image)
  assert.equal(reopened.change({op:'delete',id,revision:saved.revision}).skin,'portrait-tide')
  assert.throws(()=>reopened.images(id))
})
