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
        this.initChristmasCountdown();
    },

    getThemedValue: function(section, value) {
        var theme = Kurve.Config['Theming'][this.currentTheme];

        if ( theme === undefined || theme[section] === undefined ) return undefined;

        return theme[section][value];
    },

    // A text from Kurve.Config.Messages, unless the current theme brings its own.
    getMessage: function(key) {
        var themedMessage = this.getThemedValue('messages', key);

        return themedMessage !== undefined ? themedMessage : Kurve.Config.Messages[key];
    },

    initChristmasCountdown: function() {
        var element = document.getElementById('christmas-countdown');
        var today = new Date();
        var todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        var christmasEve = new Date(today.getFullYear(), 11, 24);

        if ( today.getMonth() === 11 && today.getDate() >= 24 && today.getDate() <= 26 ) {
            element.innerText = 'Frohe Weihnachten! 🎅';
            return;
        }

        if ( todayMidnight > christmasEve ) christmasEve.setFullYear(christmasEve.getFullYear() + 1);

        var days = Math.round((christmasEve - todayMidnight) / 86400000);

        element.innerText = days === 1 ? 'Morgen ist Heiligabend! 🎅' : 'Noch ' + days + ' Tage bis Heiligabend 🎅';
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
