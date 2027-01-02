import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useFavorites } from '../library/Favorites'
import { collections, levels, libraryPath, topics, lookup } from '../library/catalog'
import { Sketch } from '../library/Sketch'
import { Icon } from '../ui/Controls'
import { Hero } from '../merge/Hero'
import { Walkthrough } from '../merge/Walkthrough'
import type { DataSet } from '../simulation/dataset'
import { RouteDemo } from './RouteDemo'
import { reveal } from '../motion'
export function Discover() {
  const saved = useFavorites()
  const choices = {
    ...collections,
    ...(saved.length ? { 'Đã lưu': saved.map(lookup).slice(0, 3) } : {}),
  }
  const [collection, select] = useState<keyof typeof choices>('Nổi bật')
  const current = choices[collection] ? collection : 'Nổi bật'
  return (
    <section className="section" aria-labelledby="discover">
      <div className="showcase wrap">
        <div className="collection-heading">
          <h2 className="title ruled" id="discover" ref={reveal}>
            Thí nghiệm
          </h2>
          <div role="group" aria-label="Nhóm thí nghiệm" className="filters flex">
            {(Object.keys(choices) as (keyof typeof choices)[]).map((k) => (
              <button key={k} type="button" aria-pressed={k === current} onClick={() => select(k)}>
                {k}
              </button>
            ))}
          </div>
          <Link className="text-link" to={libraryPath + (current === 'Đã lưu' ? '?saved=1' : '')}>
            Xem thư viện <Icon name="arrow" />
          </Link>
        </div>
        <div className="previews" key={current} ref={reveal}>
          {choices[current]!.map((item) => (
            <Link key={item.id} className="preview" to={item.path} data-frame>
              <div className="diagram">
                <Sketch id={item.id} />
              </div>
              <div className="flex between">
                <small>
                  {topics[item.topic]} · {levels[item.level]}
                </small>
                <code>{item.worst}</code>
              </div>
              <div className="flex between">
                <h3>{item.name}</h3>
                <Icon name="arrow" />
              </div>
              <p>{item.description}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
export function AboutLab() {
  return (
    <section className="section">
      <div className="wrap about-lab">
        <h2 className="title ruled" ref={reveal}>
          Về NVDUY LAB
        </h2>
        <div className="rise" ref={reveal}>
          <p>
            Điều gì xảy ra nếu hai số bằng nhau? Một dãy đã sắp xếp có giúp tìm nhanh hơn? Mình tạo
            NVDUY LAB để bạn tự thay đổi dữ liệu và kiểm tra dự đoán của mình.
          </p>
          <Link to="/gioi-thieu" className="text-link">
            Giới thiệu dự án <Icon name="arrow" />
          </Link>
        </div>
      </div>
    </section>
  )
}

export default function Home({ save }: { save: (data: DataSet) => void }) {
  return (
    <>
      <Hero save={save} />
      <Discover />
      <RouteDemo />
      <section className="section">
        <Walkthrough />
      </section>
      <AboutLab />
    </>
  )
}
