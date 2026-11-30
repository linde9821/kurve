/**
 *
 * Program:     Kurve
 * Author:      Markus Mächler, marmaechler@gmail.com
 * License:     http://www.gnu.org/licenses/gpl.txt
 * Link:        http://achtungkurve.com
 *
 * Copyright © 2014, 2015 Markus Mächler
 *
 * Kurve is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Kurve is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with Kurve.  If not, see <http://www.gnu.org/licenses/>.
 *
 */

'use strict';

Kurve.Theming = {
    currentTheme: 'dark',

    // The theme button cycles through these in order. The label is shown while that theme is active.
    themes: [
        { name: 'default',   label: 'Lights on' },
        { name: 'dark',      label: 'Lights off' },
        { name: 'christmas', label: 'Weihnachten 🎄' },
    ],

    init: function() {
        if (Kurve.Storage.has('kurve.theme') && this.getThemeIndex(Kurve.Storage.get('kurve.theme')) !== -1) {
            this.currentTheme = Kurve.Storage.get('kurve.theme');
        } else {
            Kurve.Storage.set('kurve.theme', this.currentTheme);
        }

        u.addClass(this.currentTheme + '-theme', 'app');
        this.updateButtonText();
    },

    getThemedValue: function(section, value) {
        if (Kurve.Config['Theming'][this.currentTheme] !== undefined) {
            return Kurve.Config['Theming'][this.currentTheme][section][value];
        }
    },

    getThemeIndex: function(themeName) {
        return this.themes.map(function(theme) { return theme.name; }).indexOf(themeName);
    },

    changeTheme: function(theme) {
        u.removeClass(this.currentTheme + '-theme', 'app');
        u.addClass(theme + '-theme', 'app');

        this.currentTheme = theme;
        Kurve.Storage.set('kurve.theme', this.currentTheme);
        this.updateButtonText();
    },

    toggleTheme: function() {
        var nextIndex = (this.getThemeIndex(this.currentTheme) + 1) % this.themes.length;

        this.changeTheme(this.themes[nextIndex].name);
    },

    updateButtonText: function() {
        document.getElementById('change-theme').innerText = this.themes[this.getThemeIndex(this.currentTheme)].label;
    },
};
