import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Select } from '../components/ui/Select';
import { bibleApi, BibleTranslation } from '../lib/api';
import { userApi } from '../lib/api';
import { authClient } from '../lib/auth-client';

export function SettingsPage() {
  const { data: session } = authClient.useSession();
  const [translations, setTranslations] = useState<BibleTranslation[]>([]);
  const [preferredTranslation, setPreferredTranslation] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    bibleApi.getTranslations()
      .then(res => setTranslations(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!session?.user) return;
    userApi.getPreferences()
      .then(res => {
        setPreferredTranslation(res.data.preferredTranslationId ?? null);
      })
      .catch(() => {});
  }, [session?.user]);

  const handleTranslationChange = (value: string) => {
    setPreferredTranslation(value);
    if (!session?.user) return;
    setSaving(true);
    userApi.updatePreferences({ preferredTranslationId: value })
      .then(() => {})
      .catch(() => {})
      .finally(() => setSaving(false));
  };

  const currentTranslation = translations.find(t => t.abbreviation === preferredTranslation || t.id === preferredTranslation);

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold text-stone-900">Settings</h1>
        <p className="text-stone-600 mt-1">Configure your Bible Atlas experience</p>
      </div>

      {/* Translation Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Bible Translation</CardTitle>
          <CardDescription>Select the primary Bible translation for display and search</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3">
            <label className="label">Preferred Translation</label>
            <Select
              value={currentTranslation?.abbreviation || ''}
              onValueChange={handleTranslationChange}
              options={translations.map(t => ({ value: t.abbreviation, label: `${t.abbreviation} - ${t.name}` }))}
              placeholder="Select translation"
              disabled={saving || !session?.user}
            />
            {session?.user ? (
              <p className="text-xs text-stone-500">
                {currentTranslation ? `Your preferred translation is {currentTranslation.abbreviation}. Changes are saved automatically.` : 'Select a translation to set as your default.'}
              </p>
            ) : (
              <p className="text-xs text-stone-500">
                Sign in to save your preferred translation as default.
              </p>
            )}
          </div>
          <div className="flex items-center justify-between p-4 bg-stone-50 rounded-lg opacity-50">
            <div>
              <p className="font-medium text-stone-900">King James Version (KJV)</p>
              <p className="text-sm text-stone-500">Public Domain (US) • 1769 Oxford edition • Planned</p>
            </div>
            <Badge variant="outline">Planned</Badge>
          </div>
          <div className="flex items-center justify-between p-4 bg-stone-50 rounded-lg opacity-50">
            <div>
              <p className="font-medium text-stone-900">American Standard Version (ASV)</p>
              <p className="text-sm text-stone-500">Public Domain • 1901 edition • Planned</p>
            </div>
            <Badge variant="outline">Planned</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Display Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Display Preferences</CardTitle>
          <CardDescription>Customize how content appears</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <label className="label">Verse Display Format</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="verseFormat" defaultChecked className="text-primary-600" />
                <span>Paragraph format (default)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="verseFormat" className="text-primary-600" />
                <span>Verse-per-line format</span>
              </label>
            </div>
          </div>

          <div>
            <label className="label">Font Family</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="fontFamily" defaultChecked className="text-primary-600" />
                <span className="font-serif">Serif (Crimson Text) - for reading</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="fontFamily" className="text-primary-600" />
                <span className="font-sans">Sans-serif (Inter) - for UI</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-stone-900">Show verse numbers</p>
              <p className="text-sm text-stone-500">Display verse numbers inline with text</p>
            </div>
            <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-primary-600 transition-colors" role="switch" aria-checked="true">
              <span className="inline-block h-4 w-4 transform bg-white rounded-full transition-transform translate-x-6" />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-stone-900">Highlight character names</p>
              <p className="text-sm text-stone-500">Highlight the selected character's name in verses</p>
            </div>
            <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-primary-600 transition-colors" role="switch" aria-checked="true">
              <span className="inline-block h-4 w-4 transform bg-white rounded-full transition-transform translate-x-6" />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-stone-900">Show cross-references</p>
              <p className="text-sm text-stone-500">Display cross-reference markers in verses</p>
            </div>
            <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-stone-300 transition-colors" role="switch" aria-checked="false">
              <span className="inline-block h-4 w-4 transform bg-white rounded-full transition-transform" />
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Visualization Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Visualization</CardTitle>
          <CardDescription>Configure graph and tree display options</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="label">Default Graph Depth</label>
            <Input type="number" defaultValue="2" min="1" max="5" className="w-24" />
            <p className="text-sm text-stone-500 mt-1">Number of relationship hops to display initially</p>
          </div>

          <div>
            <label className="label">Genealogy Generations</label>
            <Input type="number" defaultValue="10" min="5" max="20" className="w-24" />
            <p className="text-sm text-stone-500 mt-1">Number of generations to show in genealogy tree</p>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-stone-900">Auto-layout on load</p>
              <p className="text-sm text-stone-500">Automatically arrange graph nodes on initial load</p>
            </div>
            <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-primary-600 transition-colors" role="switch" aria-checked="true">
              <span className="inline-block h-4 w-4 transform bg-white rounded-full transition-transform translate-x-6" />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-stone-900">Show edge labels</p>
              <p className="text-sm text-stone-500">Display relationship types on graph edges</p>
            </div>
            <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-primary-600 transition-colors" role="switch" aria-checked="true">
              <span className="inline-block h-4 w-4 transform bg-white rounded-full transition-transform translate-x-6" />
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Data & Privacy */}
      <Card className="border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="text-red-900">Data Management</CardTitle>
          <CardDescription className="text-red-800">Manage local data and privacy settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-stone-900">Clear local cache</p>
              <p className="text-sm text-stone-500">Remove cached API responses and temporary data</p>
            </div>
            <Button variant="outline" size="sm">Clear Cache</Button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-stone-900">Export my data</p>
              <p className="text-sm text-stone-500">Download your settings and preferences as JSON</p>
            </div>
            <Button variant="outline" size="sm">Export</Button>
          </div>

          <div className="pt-4 border-t border-red-200">
            <p className="text-sm text-red-800">
              <strong>Note:</strong> Account sign-in is available. Private study features are being introduced separately;
              public Bible Atlas content remains available without an account.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardHeader>
          <CardTitle>About Bible Atlas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-primary-100 rounded-xl flex items-center justify-center">
              <svg className="w-8 h-8 text-primary-600" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
              </svg>
            </div>
            <div>
              <p className="font-medium text-stone-900">Bible Atlas v0.1.0</p>
              <p className="text-sm text-stone-500">Interactive Bible knowledge and exploration platform</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-medium text-stone-700">Data Source</p>
              <p className="text-stone-600">World English Bible (Public Domain)</p>
            </div>
            <div>
              <p className="font-medium text-stone-700">Canon</p>
              <p className="text-stone-600">Protestant 66-book</p>
            </div>
            <div>
              <p className="font-medium text-stone-700">License</p>
              <p className="text-stone-600">MIT License</p>
            </div>
            <div>
              <p className="font-medium text-stone-700">Repository</p>
              <p className="text-stone-600">github.com/yourusername/bible-atlas</p>
            </div>
          </div>

          <div className="pt-4 border-t border-stone-200">
            <p className="text-sm text-stone-600">
              Built with React, TypeScript, Fastify, PostgreSQL, Cytoscape.js, and D3.js.
              Designed for Scripture-first, traceable, and verifiable Bible study.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}