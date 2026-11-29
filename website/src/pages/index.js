import React from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import styles from './index.module.css';

const FEATURES = [
  {
    badge: 'On-Device OCR + Auto-Crop',
    title: 'Smart Box-Art Detection',
    description:
      'Snap a photo of MINI GT, Pop Race, Kaido House, Inno64, or Hot Wheels packaging. MyDiecast auto-crops the box for your confirmation and extracts Model Maker, Car Manufacturer, Car Name, Scale, and SKU offline.',
  },
  {
    badge: 'Structured Collector Schema',
    title: 'Maker vs. Automaker Separation',
    description:
      'Accurately stores the Diecast Model Maker (e.g., MINI GT, Pop Race) separately from the real-world Car Manufacturer (e.g., Mercedes-Benz, Ferrari, Porsche) and specific Car Name.',
  },
  {
    badge: 'Store Companion',
    title: 'Multi-Modal Smart Search',
    description:
      'Search instantly by text and brand chips, scan box art in hobby shops to check if you already own a release, or run local TFLite MobileNetV2 visual matching on loose cars.',
  },
  {
    badge: 'Built for Hauls',
    title: 'Rapid Multi-Car Entry',
    description:
      'Use "Save & Add Next Car" to catalog entire hauls back-to-back while retaining active Model Maker and Scale settings, with automatic duplicate-ownership warnings.',
  },
  {
    badge: '100% Local-First Privacy',
    title: 'Offline & Portable JSON Backups',
    description:
      'No cloud accounts, servers, or analytics. Export and share your entire collection as a clean JSON file and restore it across devices anytime.',
  },
  {
    badge: 'Material Design 3',
    title: 'Modern UI & Pinch-to-Zoom',
    description:
      'Designed with Material Design 3 Light, Dark, and System themes, searchable brand pickers with typo correction, and full-screen pinch-to-zoom car inspection.',
  },
];

function HomepageHeader() {
  const {siteConfig} = useDocusaurusContext();
  const bannerUrl = useBaseUrl('/img/github_banner.jpg');
  return (
    <header className={styles.heroBanner}>
      <div className="container">
        <img
          src={bannerUrl}
          alt="MyDiecast Sunset Highway Banner"
          style={{
            width: '100%',
            maxWidth: 720,
            borderRadius: 18,
            marginBottom: '1.25rem',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
          }}
        />
        <Heading as="h1" className="hero__title">
          {siteConfig.title}
        </Heading>
        <p className="hero__subtitle">{siteConfig.tagline}</p>
        <div className={styles.buttons}>
          <Link className="button button--primary button--lg" to="/docs/intro">
            Explore Documentation
          </Link>
          <Link
            className="button button--secondary button--lg"
            to="/docs/getting-started/installation">
            Build & Install
          </Link>
        </div>
      </div>
    </header>
  );
}

export default function Home() {
  return (
    <Layout
      title="Diecast Collection Manager"
      description="Privacy-first React Native diecast car collection manager with on-device box-art OCR and TensorFlow Lite visual search.">
      <HomepageHeader />
      <main className={styles.featuresSection}>
        <div className="container">
          <div className="row">
            {FEATURES.map((feature, idx) => (
              <div key={idx} className={clsx('col col--4 margin-bottom--lg')}>
                <div className={styles.featureCard}>
                  <span className={styles.featureBadge}>{feature.badge}</span>
                  <Heading as="h3">{feature.title}</Heading>
                  <p>{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </Layout>
  );
}
