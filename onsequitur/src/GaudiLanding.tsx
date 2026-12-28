import React from 'react';
import { Link } from 'react-router-dom';

interface DemoLink {
  id: string;
  label: string;
}

interface SuiteEntry {
  id: string;
  name: string;
  description: string;
  demos: DemoLink[];
}

interface SupportingCrate {
  name: string;
  description: string;
}

const SUITES: SuiteEntry[] = [
  {
    id: 'asawa',
    name: 'asawa',
    description:
      'pointerless half-edge combinatorial-map manifold (2D surfaces & 1.5D graphs) with an edge/edge topological genus-change operator, multigrid, and swept CCD — backed by 17 Lean 4 proofs closing edge cases.',
    demos: [
      { id: 'enright', label: 'enright' },
      { id: 'kissing', label: 'kissing' },
      { id: 'pinch', label: 'pinch' },
      { id: 'sheet', label: 'sheet' },
      { id: 'box', label: 'box' },
      { id: 'graph', label: 'graph' },
    ],
  },
  {
    id: 'calder',
    name: 'calder',
    description:
      'composable Barnes-Hut treecodes, fast winding numbers, regularized Biot-Savart vortex flows, and Tree-HSS / ULV hierarchical solvers.',
    demos: [
      { id: 'fast-winding', label: 'fast winding' },
      { id: 'vortex', label: 'vortex' },
      { id: 'tangent-point', label: 'tangent point' },
    ],
  },
  {
    id: 'gabo',
    name: 'gabo',
    description:
      'conformal unknotting flows on asawa with Lie/quaternion energies, Sobolev preconditioning, and swept CCD.',
    demos: [
      { id: 'trefoil', label: 'trefoil' },
      { id: 'unknot', label: 'unknot' },
      { id: 'figure8', label: 'figure8' },
    ],
  },
  {
    id: 'sequin',
    name: 'sequin',
    description:
      'implicit surface fields over calder treecodes — biharmonic Dupin coverage, harmonic Seifert surfaces, magnetic envelopes, Clebsch Hopf, rectifying, Plücker, and Möbius cocycle sheets.',
    demos: [
      { id: 'dupin', label: 'dupin' },
      { id: 'rectifying', label: 'rectifying' },
      { id: 'seifert', label: 'seifert' },
      { id: 'magnetic', label: 'magnetic' },
      { id: 'clebsch', label: 'clebsch' },
      { id: 'plucker', label: 'plucker' },
      { id: 'cocycle', label: 'cocycle' },
    ],
  },
  {
    id: 'hepworth',
    name: 'hepworth',
    description:
      'block Projective Dynamics and Gauss–Newton solver for surfaces, conformal shear, and Cosserat rods with collision.',
    demos: [
      { id: 'area', label: 'area' },
      { id: 'arap', label: 'arap' },
      { id: 'bending', label: 'bending' },
      { id: 'crossratio', label: 'crossratio' },
      { id: 'rod', label: 'rod' },
    ],
  },
  {
    id: 'windychen',
    name: 'windychen',
    description:
      'braid/knot algebra, Alexander polynomials, spatial layouts, and Möbius / Cromwell wrap animations.',
    demos: [
      { id: 'arc_grid', label: 'arc_grid' },
      { id: 'arc_sphere', label: 'arc_sphere' },
      { id: 'arc_cylinder', label: 'arc_cylinder' },
      { id: 'arc_book', label: 'arc_book' },
      { id: 'baseball_seam', label: 'baseball_seam' },
      { id: 'torus_sleeve', label: 'torus_sleeve' },
      { id: 'saddle', label: 'saddle' },
      { id: 'mobius', label: 'mobius' },
    ],
  },
];

const SUPPORTING_CRATES: SupportingCrate[] = [
  { name: 'arp', description: 'Morton radix BVH, AABB trees, and spatial pyramids.' },
  {
    name: 'albers',
    description:
      'least-squares primitive fitting (spheres, quadrics, Darboux cyclides) and Lie sphere geometry.',
  },
  {
    name: 'lipchitz',
    description: 'regularised marching tetrahedra and branch-cut isosurface extraction.',
  },
  {
    name: 'numeric',
    description: 'pluggable line searches and preconditioned L-BFGS / NLCG optimizers.',
  },
  { name: 'duchamp', description: 'shared immediate-mode demo interface and geometry logger.' },
  {
    name: 'vermeer',
    description: 'deferred SSAO and camera-sorted transparency renderer on wgpu.',
  },
];

const GaudiLanding: React.FC = () => (
  <div className="max-w-2xl mx-auto text-left text-sm leading-relaxed">
    <p className="mb-6" style={{ color: 'var(--fg)' }}>
      <a
        href="https://github.com/apetrock/libgaudi"
        target="_blank"
        rel="noreferrer"
        className="font-semibold underline"
        style={{ color: 'var(--accent)' }}
      >
        libgaudi
      </a>{' '}
      is an umbrella of physics, geometry, and mesh processing libraries in Rust, designed to work
      together or be used standalone in other applications. All demos below compile to WebAssembly
      and run live in WebGPU.
    </p>

    <ul className="list-none p-0 m-0 space-y-4">
      {SUITES.map((suite) => (
        <li key={suite.id}>
          <div style={{ color: 'var(--fg)' }}>
            <Link
              to={`/libgaudi/${suite.id}/${suite.demos[0].id}`}
              className="font-semibold no-underline hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              {suite.name}
            </Link>
            <span>: {suite.description}</span>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-xs">
            {suite.demos.map((d) => (
              <Link
                key={d.id}
                to={`/libgaudi/${suite.id}/${d.id}`}
                className="gaudi-demo-link"
              >
                {d.label}
              </Link>
            ))}
            <span className="site-muted" aria-hidden="true">·</span>
            <a
              href={`https://github.com/apetrock/${suite.id}`}
              target="_blank"
              rel="noreferrer"
              className="gaudi-repo-link"
            >
              github ↗
            </a>
          </div>
        </li>
      ))}
    </ul>

    <ul className="list-none p-0 m-0 space-y-1.5 border-t site-rule pt-4 mt-6 text-xs site-muted">
      {SUPPORTING_CRATES.map((crate) => (
        <li key={crate.name}>
          <a
            href={`https://github.com/apetrock/${crate.name}`}
            target="_blank"
            rel="noreferrer"
            title={`https://github.com/apetrock/${crate.name}`}
            className="gaudi-repo-link"
          >
            <code className="font-semibold">{crate.name}</code>
          </a>
          : {crate.description}
          {crate.name === 'duchamp' && (
            <>
              {' '}
              <span className="site-muted" aria-hidden="true">·</span>{' '}
              <Link to="/libgaudi/duchamp/braid_planar" className="gaudi-demo-link">
                braid planar
              </Link>
            </>
          )}
        </li>
      ))}
    </ul>
  </div>
);

export default GaudiLanding;
